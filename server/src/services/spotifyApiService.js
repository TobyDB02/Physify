const { getValidAccessToken } = require("./tokenService");

const SPOTIFY_API_BASE_URL = "https://api.spotify.com/v1";

async function spotifyRequest(endpoint, options = {}) {
    const accessToken = await getValidAccessToken();

    const response = await fetch(`${SPOTIFY_API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error?.message || "Spotify API request failed");
    }

    return data;
}

async function getCurrentUserProfile() {
    return spotifyRequest("/me");
}

async function getCurrentPlayback() {
    return spotifyRequest("/me/player");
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

async function searchSpotify(query, type = "album,artist,track", limit = 20) {
    const encodedQuery = encodeURIComponent(query);
    const encodedType = encodeURIComponent(type);

    return spotifyRequest(`/search?q=${encodedQuery}&type=${encodedType}&limit=${limit}`);
}

module.exports = {
    spotifyRequest,
    getCurrentUserProfile,
    getCurrentPlayback,
    getCurrentlyPlayingTrack,
    getRecentlyPlayedTracks,
    getSavedAlbums,
    getAlbumById,
    getAlbumTracks,
    getArtistById,
    searchSpotify
};