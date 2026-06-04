const express = require("express");
const {
  getArtistAlbums,
  getAlbumTracks,
  getArtistById,
  searchSpotify
} = require("../services/spotifyApiService");
const {
  readArtistDiscographyCache,
  writeArtistDiscographyCache
} = require("../services/localJsonDatabaseService");

const router = express.Router();

function getFirstBilledArtist(artists = []) {
  return artists?.[0] || null;
}

function looksLikeSpotifyId(value = "") {
  return /^[A-Za-z0-9]{22}$/.test(String(value));
}

function normaliseArtistNameForMatching(name = "") {
  return String(name)
    .toLowerCase()
    .replace(/\$/g, "s")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getSpotifyArtistResults(searchResponse = {}) {
  const artistResults = searchResponse.artists?.items ||
    searchResponse.results?.artists?.items ||
    searchResponse.artists ||
    searchResponse.results?.artists ||
    [];

  return Array.isArray(artistResults) ? artistResults : [];
}

async function resolveArtistIdFromInput(artistInput, cache = {}) {
  const decodedArtistInput = decodeURIComponent(String(artistInput || "").trim());

  if (!decodedArtistInput) {
    throw new Error("Artist ID is required");
  }

  if (looksLikeSpotifyId(decodedArtistInput)) {
    return {
      artistId: decodedArtistInput,
      artistName: null,
      originalArtistInput: decodedArtistInput
    };
  }

  const cachedEntry = cache[decodedArtistInput] || Object.values(cache).find((cacheEntry) => {
    return cacheEntry?.artistName === decodedArtistInput;
  });

  if (cachedEntry?.artistId && looksLikeSpotifyId(cachedEntry.artistId)) {
    return {
      artistId: cachedEntry.artistId,
      artistName: cachedEntry.artistName || decodedArtistInput,
      originalArtistInput: decodedArtistInput
    };
  }

  const searchResponse = await searchSpotify(decodedArtistInput, "artist", 10);
  const artistResults = getSpotifyArtistResults(searchResponse);
  const normalisedInput = normaliseArtistNameForMatching(decodedArtistInput);
  const resolvedArtist = artistResults.find((artist) => {
    return normaliseArtistNameForMatching(artist?.name) === normalisedInput;
  });

  if (!resolvedArtist?.id) {
    throw new Error(`Could not resolve an exact Spotify artist ID for ${decodedArtistInput}`);
  }

  return {
    artistId: resolvedArtist.id,
    artistName: resolvedArtist.name || decodedArtistInput,
    originalArtistInput: decodedArtistInput
  };
}

function isLocalPacingError(message = "") {
  return message.toLowerCase().includes("paced locally");
}

function isSpotifyRateLimitError(message = "") {
  const safeMessage = message.toLowerCase();

  return safeMessage.includes("rate limit") ||
    safeMessage.includes("cooling down") ||
    safeMessage.includes("429") ||
    safeMessage.includes("retry-after");
}

function getRetrySecondsFromMessage(message = "") {
  const retryMatch = message.match(/try again in\s+(\d+)\s+seconds?/i);
  if (!retryMatch) return null;
  return Number(retryMatch[1]) || null;
}

function mapSpotifyTrack(track, album) {
  const firstBilledArtist = getFirstBilledArtist(track.artists);
  const artistName = track.artists?.map((artist) => artist.name).join(", ") || album.artists?.[0]?.name || "Unknown Artist";

  return {
    id: track.id,
    title: track.name,
    artistName,
    artistId: firstBilledArtist?.id || album.artists?.[0]?.id || null,
    firstBilledArtistId: firstBilledArtist?.id || album.artists?.[0]?.id || null,
    firstBilledArtistName: firstBilledArtist?.name || album.artists?.[0]?.name || artistName,
    albumId: album.id,
    albumName: album.name,
    coverImage: album.images?.[0]?.url || null,
    uri: track.uri,
    durationMs: track.duration_ms,
    durationSeconds: Math.round((track.duration_ms || 0) / 1000),
    trackNumber: track.track_number,
    discNumber: track.disc_number,
    spotifyUrl: track.external_urls?.spotify || null,
    playCount: 0
  };
}

function mapSpotifyAlbum(album, artistId) {
  const firstBilledArtist = getFirstBilledArtist(album.artists);
  const artistName = album.artists?.map((artist) => artist.name).join(", ") || "Unknown Artist";

  return {
    id: album.id,
    albumId: album.id,
    name: album.name,
    title: album.name,
    artistId: artistId || firstBilledArtist?.id || null,
    artistName,
    firstBilledArtistId: artistId || firstBilledArtist?.id || null,
    firstBilledArtistName: firstBilledArtist?.name || artistName,
    releaseYear: album.release_date?.slice(0, 4) || "Unknown year",
    releaseDate: album.release_date || null,
    type: album.album_type || "album",
    imageUrl: album.images?.[0]?.url || null,
    coverImage: album.images?.[0]?.url || null,
    totalTracks: album.total_tracks || 0,
    spotifyUrl: album.external_urls?.spotify || null,
    uri: album.uri || `spotify:album:${album.id}`,
    songs: []
  };
}

function removeDuplicateAlbums(albums = []) {
  const albumsByNameAndYear = new Map();

  albums.forEach((album) => {
    const normalizedName = album.name.toLowerCase().trim();
    const releaseYear = album.release_date?.slice(0, 4) || "unknown";
    const key = `${normalizedName}-${releaseYear}`;

    if (!albumsByNameAndYear.has(key)) {
      albumsByNameAndYear.set(key, album);
      return;
    }

    const existingAlbum = albumsByNameAndYear.get(key);

    if ((album.total_tracks || 0) > (existingAlbum.total_tracks || 0)) {
      albumsByNameAndYear.set(key, album);
    }
  });

  return Array.from(albumsByNameAndYear.values());
}

async function getCompleteArtistAlbums(artistId) {
  const limit = 5;
  const delayBetweenRequestsMs = 5 * 1000;
  const maxSpotifyOffset = 1000;
  let offset = 0;
  let total = null;
  let albums = [];

  while (total === null || offset < total) {
    if (offset > maxSpotifyOffset) break;

    console.log(`[artistRoutes] Requesting artist albums: artistId=${artistId}, limit=${limit}, offset=${offset}`);
    const response = await getArtistAlbums(artistId, limit, offset);
    const items = response?.items || [];

    if (total === null) {
      total = Number(response?.total) || items.length;
    }

    albums = albums.concat(items);

    if (items.length < limit) break;

    offset += limit;
    if (offset > maxSpotifyOffset) break;

    await new Promise((resolve) => setTimeout(resolve, delayBetweenRequestsMs));
  }

  return {
    items: albums,
    total: total ?? albums.length,
    fetchedTotal: albums.length,
    spotifyReportedTotal: total ?? albums.length,
    limit,
    delayBetweenRequestsMs,
    offset: 0,
    reachedSpotifyOffsetLimit: Number(total) > albums.length
  };
}

function isCacheFresh(cachedDiscography, maxAgeMs = 24 * 60 * 60 * 1000) {
  if (!cachedDiscography?.cachedAt) return false;

  const cachedAtTime = new Date(cachedDiscography.cachedAt).getTime();

  if (!Number.isFinite(cachedAtTime)) return false;

  return Date.now() - cachedAtTime < maxAgeMs;
}

function hasArtistMetadata(cachedDiscography) {
  return Boolean(
    cachedDiscography?.artistName &&
    (cachedDiscography?.artistImageUrl || cachedDiscography?.imageUrl)
  );
}

function hasDiscographyTotals(cachedDiscography) {
  return Boolean(
    Number.isFinite(Number(cachedDiscography?.totalAlbums)) &&
    Number.isFinite(Number(cachedDiscography?.totalSongs)) &&
    Array.isArray(cachedDiscography?.releases)
  );
}

function isUsableCachedDiscography(cachedDiscography) {
  return Boolean(
    isCacheFresh(cachedDiscography) &&
    hasArtistMetadata(cachedDiscography) &&
    hasDiscographyTotals(cachedDiscography)
  );
}

function getCacheKey({ artistId, maxAlbums, includeTracks }) {
  return `${artistId}:${maxAlbums}:${includeTracks ? "with-tracks" : "metadata-only"}`;
}

router.get("/:artistId/discography", async (req, res) => {
  try {
    const artistInput = req.params.artistId;
    const includeTracks = req.query.includeTracks === "true";
    const forceRefresh = req.query.forceRefresh === "true";

    if (!artistInput) {
      return res.status(400).json({ error: "Artist ID is required" });
    }

    const cache = await readArtistDiscographyCache();
    const resolvedArtist = await resolveArtistIdFromInput(artistInput, cache);
    const artistId = resolvedArtist.artistId;
    console.log(`[artistRoutes] Fetching discography for ${resolvedArtist.artistName || resolvedArtist.originalArtistInput} using Spotify artist ID ${artistId}. includeTracks=${includeTracks}, forceRefresh=${forceRefresh}`);
    const artistInputName = resolvedArtist.artistName || resolvedArtist.originalArtistInput;
    const cacheKey = getCacheKey({ artistId, maxAlbums: "all", includeTracks });
    const cachedDiscography = cache[cacheKey] || cache[artistId] || cache[artistInputName] || cache[resolvedArtist.originalArtistInput];

    if (cachedDiscography && !isUsableCachedDiscography(cachedDiscography)) {
      console.log(`[artistRoutes] Cache entry found for ${artistInputName}, but it is missing fresh metadata/totals. Refreshing from Spotify.`);
    }

    if (forceRefresh && cachedDiscography) {
      console.log(`[artistRoutes] Sync requested for ${artistInputName}. Rechecking Spotify discography.`);
    }

    if (!forceRefresh && isUsableCachedDiscography(cachedDiscography)) {
      return res.json({
        ...cachedDiscography,
        cacheStatus: "fresh"
      });
    }

    const artistResponse = await getArtistById(artistId);
    const albumsResponse = await getCompleteArtistAlbums(artistId);

    const uniqueAlbums = removeDuplicateAlbums(albumsResponse.items || []);

    const releases = await Promise.all(
      uniqueAlbums.map(async (album) => {
        const mappedAlbum = mapSpotifyAlbum(album, artistId);

        if (!includeTracks) {
          return mappedAlbum;
        }

        try {
          const tracksResponse = await getAlbumTracks(album.id, 50, 0);
          const songs = (tracksResponse.items || []).map((track) => mapSpotifyTrack(track, album));

          return {
            ...mappedAlbum,
            totalTracks: album.total_tracks || songs.length || 0,
            songs,
            trackListStatus: "loaded"
          };
        } catch (trackErr) {
          return {
            ...mappedAlbum,
            songs: [],
            trackListStatus: "unavailable",
            trackListMessage: trackErr.message
          };
        }
      })
    );

    const totalAlbums = releases.length;
    const totalSongs = releases.reduce((total, release) => total + (Number(release.totalTracks) || 0), 0);

    const artistImageUrl = artistResponse?.images?.[0]?.url || artistResponse?.images?.[1]?.url || artistResponse?.images?.[2]?.url || null;
    const artistName = artistResponse?.name || releases?.[0]?.firstBilledArtistName || releases?.[0]?.artistName || null;

    const discography = {
      artistId,
      requestedArtist: resolvedArtist.originalArtistInput,
      artistName,
      artistImageUrl,
      imageUrl: artistImageUrl,
      spotifyUrl: artistResponse?.external_urls?.spotify || null,
      totalAlbums,
      totalSongs,
      totalTracks: totalSongs,
      spotifyReportedTotalAlbums: albumsResponse.spotifyReportedTotal ?? totalAlbums,
      fetchedTotalAlbums: albumsResponse.fetchedTotal ?? totalAlbums,
      reachedSpotifyOffsetLimit: Boolean(albumsResponse.reachedSpotifyOffsetLimit),
      releases,
      cachedAt: new Date().toISOString(),
      cacheStatus: forceRefresh ? "synced" : "refreshed",
      updatedAt: new Date().toISOString()
    };

    await writeArtistDiscographyCache({
      ...cache,
      [artistId]: discography,
      [cacheKey]: discography,
      ...(artistName ? { [artistName]: discography } : {}),
      ...(artistInputName ? { [artistInputName]: discography } : {}),
      ...(resolvedArtist.originalArtistInput ? { [resolvedArtist.originalArtistInput]: discography } : {})
    });

    return res.json(discography);
  } catch (err) {
    const statusCode = isSpotifyRateLimitError(err.message) || isLocalPacingError(err.message) ? 429 : 500;

    try {
      const fallbackCache = await readArtistDiscographyCache();
      const fallbackCacheKey = getCacheKey({
        artistId: req.params.artistId,
        maxAlbums: "all",
        includeTracks: req.query.includeTracks === "true"
      });
      const decodedFallbackArtist = decodeURIComponent(req.params.artistId || "");
      const fallbackDiscography = fallbackCache[fallbackCacheKey] || fallbackCache[req.params.artistId] || fallbackCache[decodedFallbackArtist];

      if (fallbackDiscography && !hasDiscographyTotals(fallbackDiscography)) {
        console.log(`[artistRoutes] Ignoring stale image-only cache for ${decodedFallbackArtist || req.params.artistId}. Original error: ${err.message}`);
      }

      if (hasDiscographyTotals(fallbackDiscography)) {
        return res.json({
          ...fallbackDiscography,
          cacheStatus: "stale",
          warning: err.message
        });
      }
    } catch {
      // Continue to the error response if the local cache cannot be read.
    }

    return res.status(statusCode).json({
      error: "Failed to fetch artist discography",
      details: err.message,
      retryAfterSeconds: getRetrySecondsFromMessage(err.message),
      note: "No usable cached discography totals were available. Check the backend console for the exact Spotify request step."
    });
  }
});

module.exports = router;
