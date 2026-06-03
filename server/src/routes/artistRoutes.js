const express = require("express");
const {
  getAllArtistAlbums,
  getAlbumTracks
} = require("../services/spotifyApiService");
const {
  readArtistDiscographyCache,
  writeArtistDiscographyCache
} = require("../services/localJsonDatabaseService");

const router = express.Router();

function getFirstBilledArtist(artists = []) {
  return artists?.[0] || null;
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

function isCacheFresh(cachedDiscography, maxAgeMs = 24 * 60 * 60 * 1000) {
  if (!cachedDiscography?.cachedAt) return false;

  const cachedAtTime = new Date(cachedDiscography.cachedAt).getTime();

  if (!Number.isFinite(cachedAtTime)) return false;

  return Date.now() - cachedAtTime < maxAgeMs;
}

function getCacheKey({ artistId, maxAlbums, includeTracks }) {
  return `${artistId}:${maxAlbums}:${includeTracks ? "with-tracks" : "metadata-only"}`;
}

router.get("/:artistId/discography", async (req, res) => {
  try {
    const { artistId } = req.params;
    const maxAlbums = Number(req.query.maxAlbums) || 500;
    const includeTracks = req.query.includeTracks !== "false";

    if (!artistId) {
      return res.status(400).json({ error: "Artist ID is required" });
    }

    const cacheKey = getCacheKey({ artistId, maxAlbums, includeTracks });
    const cache = await readArtistDiscographyCache();
    const cachedDiscography = cache[cacheKey] || cache[artistId];

    if (isCacheFresh(cachedDiscography)) {
      return res.json({
        ...cachedDiscography,
        cacheStatus: "fresh"
      });
    }

    const albumsResponse = await getAllArtistAlbums(artistId, maxAlbums);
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

    const discography = {
      artistId,
      totalAlbums,
      totalSongs,
      releases,
      cachedAt: new Date().toISOString(),
      cacheStatus: "refreshed"
    };

    await writeArtistDiscographyCache({
      ...cache,
      [artistId]: discography,
      [cacheKey]: discography
    });

    return res.json(discography);
  } catch (err) {
    const statusCode = isSpotifyRateLimitError(err.message) || isLocalPacingError(err.message) ? 429 : 500;

    try {
      const fallbackCache = await readArtistDiscographyCache();
      const fallbackDiscography = fallbackCache[req.params.artistId];

      if (fallbackDiscography) {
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
      retryAfterSeconds: getRetrySecondsFromMessage(err.message)
    });
  }
});

module.exports = router;
