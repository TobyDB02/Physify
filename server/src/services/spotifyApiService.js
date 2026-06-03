const {
    getCachedValue,
    getStaleCachedValue,
    setCachedValue
} = require("./spotifyCacheService");
const {
    isRequestCoolingDown,
    setRequestCooldown,
    getRemainingCooldownSeconds,
    getPacingWaitSeconds,
    canStartSpotifyRequest,
    recordSpotifyRequest
} = require("./spotifyRateLimitService");
const { getValidAccessToken } = require("./tokenService");


const SPOTIFY_API_BASE_URL = "https://api.spotify.com/v1";
const MAX_LOCAL_PACING_AUTO_WAIT_SECONDS = 30;


function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCacheKey(endpoint, options = {}) {
    const method = options.method || "GET";
    return `${method}:${endpoint}`;
}

function shouldCacheSpotifyRequest(endpoint, method) {
    if (method !== "GET") return false;

    const uncachedEndpoints = [
        "/me/player",
        "/me/player/currently-playing",
        "/me/player/devices"
    ];

    return !uncachedEndpoints.some((uncachedEndpoint) => endpoint.startsWith(uncachedEndpoint));
}



async function spotifyRequest(endpoint, options = {}, attempt = 0) {
    const method = options.method || "GET";
    const cacheKey = getCacheKey(endpoint, options);
    const cooldownKey = cacheKey;

    const canUseCache = shouldCacheSpotifyRequest(endpoint, method);

    if (canUseCache) {
        const cachedResponse = getCachedValue(cacheKey);

        if (cachedResponse) {
            return cachedResponse;
        }
    }

    if (isRequestCoolingDown(cooldownKey)) {
        if (canUseCache) {
            const staleCachedResponse = getStaleCachedValue(cacheKey);

            if (staleCachedResponse) {
                return staleCachedResponse;
            }
        }

        throw new Error(
            `Spotify request is cooling down. Try again in ${getRemainingCooldownSeconds(cooldownKey)} seconds.`
        );
    }

    if (!canStartSpotifyRequest(endpoint, method)) {
        const pacingWaitSeconds = getPacingWaitSeconds(endpoint, method);

        if (canUseCache) {
            const staleCachedResponse = getStaleCachedValue(cacheKey);

            if (staleCachedResponse) {
                return staleCachedResponse;
            }
        }

        if (pacingWaitSeconds > 0 && pacingWaitSeconds <= MAX_LOCAL_PACING_AUTO_WAIT_SECONDS) {
            await wait(pacingWaitSeconds * 1000);
        } else {
            throw new Error(
                `Spotify request is being paced locally to avoid rate limits. Try again in ${pacingWaitSeconds} seconds.`
            );
        }
    }

    recordSpotifyRequest(endpoint, method);

    const accessToken = await getValidAccessToken();

    const response = await fetch(`${SPOTIFY_API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const text = await response.text();
    let data = null;

    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }

    if (response.status === 429) {
        const retryAfter = Number(response.headers.get("retry-after"));
        const retryAfterSeconds = Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter
            : Math.min(2 ** attempt, 30);

        setRequestCooldown(cooldownKey, retryAfterSeconds * 1000);

        if (canUseCache) {
            const staleCachedResponse = getStaleCachedValue(cacheKey);

            if (staleCachedResponse) {
                return staleCachedResponse;
            }
        }

        if (attempt < 2 && retryAfterSeconds <= 10) {
            await wait(retryAfterSeconds * 1000);
            return spotifyRequest(endpoint, options, attempt + 1);
        }

        throw new Error(`Spotify rate limit exceeded. Try again in ${retryAfterSeconds} seconds.`);
    }

    if (!response.ok) {
        throw new Error(
            data?.error?.message ||
            data?.error_description ||
            data ||
            "Spotify API request failed"
        );
    }

    if (canUseCache) {
        setCachedValue(cacheKey, data);
    }

    return data;
}

async function getCurrentUserProfile() {
    return spotifyRequest("/me");
}

async function getCurrentPlayback() {
    return spotifyRequest("/me/player");
}

async function getAvailableDevices() {
    return spotifyRequest("/me/player/devices");
}

async function startPlayback({ uri, uris, contextUri, deviceId } = {}) {
    const query = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : "";
    const body = {};

    if (Array.isArray(uris) && uris.length > 0) {
        body.uris = uris;
    } else if (uri) {
        body.uris = [uri];
    }

    if (contextUri) {
        body.context_uri = contextUri;
    }

    return spotifyRequest(`/me/player/play${query}`, {
        method: "PUT",
        body: JSON.stringify(body)
    });
}

async function pausePlayback(deviceId) {
    const query = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : "";

    return spotifyRequest(`/me/player/pause${query}`, {
        method: "PUT"
    });
}

async function skipToNextTrack(deviceId) {
    const query = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : "";

    return spotifyRequest(`/me/player/next${query}`, {
        method: "POST"
    });
}

async function skipToPreviousTrack(deviceId) {
    const query = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : "";

    return spotifyRequest(`/me/player/previous${query}`, {
        method: "POST"
    });
}

async function getCurrentlyPlayingTrack() {
    return spotifyRequest("/me/player/currently-playing");
}

async function getRecentlyPlayedTracks(limit = 20) {
    return spotifyRequest(`/me/player/recently-played?limit=${limit}`);
}

async function getSavedAlbums(limit = 50, offset = 0) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 50);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    return spotifyRequest(`/me/albums?limit=${safeLimit}&offset=${safeOffset}`);
}

async function getAlbumById(albumId) {
    return spotifyRequest(`/albums/${albumId}`);
}

async function getAlbumTracks(albumId, limit = 50, offset = 0) {
    return spotifyRequest(`/albums/${albumId}/tracks?limit=${limit}&offset=${offset}`);
}

async function getArtistById(artistId) {
    return spotifyRequest(`/artists/${artistId}`);
}

async function getArtistAlbums(artistId, limit = 50, offset = 0) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 50);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    return spotifyRequest(`/artists/${artistId}/albums?include_groups=album,single&limit=${safeLimit}&offset=${safeOffset}`);
}

async function getAllArtistAlbums(artistId, maxAlbums = 200) {
    const safeMaxAlbums = Math.max(Number(maxAlbums) || 200, 1);
    const limit = 50;
    let offset = 0;
    let albums = [];
    let total = null;

    while (albums.length < safeMaxAlbums) {
        const response = await getArtistAlbums(artistId, limit, offset);
        const items = response?.items || [];

        albums = albums.concat(items);
        total = Number(response?.total) || total;

        if (items.length < limit) break;
        if (total !== null && albums.length >= total) break;

        offset += limit;
    }

    return {
        items: albums.slice(0, safeMaxAlbums),
        total: total ?? albums.length,
        limit,
        offset: 0
    };
}

async function searchSpotify(query, type = "album,artist,track", limit = 20) {
    const encodedQuery = encodeURIComponent(query);
    const encodedType = encodeURIComponent(type);

    return spotifyRequest(`/search?q=${encodedQuery}&type=${encodedType}&limit=${limit}`);
}

module.exports = {
    spotifyRequest,
    getCurrentUserProfile,
    getCurrentPlayback,
    getAvailableDevices,
    startPlayback,
    pausePlayback,
    skipToNextTrack,
    skipToPreviousTrack,
    getCurrentlyPlayingTrack,
    getRecentlyPlayedTracks,
    getSavedAlbums,
    getAlbumById,
    getAlbumTracks,
    getArtistById,
    getArtistAlbums,
    getAllArtistAlbums,
    searchSpotify
};