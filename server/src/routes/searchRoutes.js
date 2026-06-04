const express = require("express");
const { searchSpotify } = require("../services/spotifyApiService");
const { getLastFmArtistTags } = require("../services/lastfmApiService");

const router = express.Router();

function mapSpotifyAlbum(album) {
  return {
    id: album.id,
    type: "album",
    title: album.name,
    artistName: album.artists?.map((artist) => artist.name).join(", ") || "Unknown Artist",
    artistId: album.artists?.[0]?.id || null,
    releaseDate: album.release_date,
    totalTracks: album.total_tracks,
    coverImage: album.images?.[0]?.url || null,
    spotifyUrl: album.external_urls?.spotify || null,
    uri: album.uri,
    contextUri: album.uri || `spotify:album:${album.id}`
  };
}

function mapSpotifyArtist(artist) {
  return {
    id: artist.id,
    type: "artist",
    name: artist.name,
    genres: artist.genres || [],
    imageUrl: artist.images?.[0]?.url || null,
    spotifyUrl: artist.external_urls?.spotify || null,
    uri: artist.uri
  };
}

async function enrichArtistsWithLastFmGenres(artists = []) {
  const mappedArtists = artists.map(mapSpotifyArtist);
  const artistsToEnrich = mappedArtists.slice(0, 10);

  const enrichedArtists = await Promise.allSettled(
    artistsToEnrich.map(async (artist) => {
      const lastFmGenres = await getLastFmArtistTags(artist.name);

      return {
        ...artist,
        genres: Array.isArray(lastFmGenres) && lastFmGenres.length > 0
          ? lastFmGenres
          : artist.genres
      };
    })
  );

  const enrichedArtistMap = new Map();

  enrichedArtists.forEach((result) => {
    if (result.status === "fulfilled") {
      enrichedArtistMap.set(result.value.id, result.value);
    }
  });

  return mappedArtists.map((artist) => enrichedArtistMap.get(artist.id) || artist);
}

function mapSpotifyTrack(track) {
  return {
    id: track.id,
    type: "track",
    title: track.name,
    artistName: track.artists?.map((artist) => artist.name).join(", ") || "Unknown Artist",
    albumName: track.album?.name || "Unknown Album",
    albumId: track.album?.id || null,
    coverImage: track.album?.images?.[0]?.url || null,
    durationMs: track.duration_ms,
    spotifyUrl: track.external_urls?.spotify || null,
    uri: track.uri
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

router.get("/", async (req, res) => {
  const query = String(req.query.q || "").trim();
  const type = String(req.query.type || "album,artist,track");
  const limit = Number(req.query.limit) || 10;

  if (!query) {
    return res.status(400).json({
      error: "Search query is required"
    });
  }

  try {
    const data = await searchSpotify(query, type, limit);
    const artists = await enrichArtistsWithLastFmGenres(data.artists?.items || []);

    return res.json({
      albums: data.albums?.items?.map(mapSpotifyAlbum) || [],
      artists,
      tracks: data.tracks?.items?.map(mapSpotifyTrack) || []
    });
  } catch (err) {
    const statusCode = isLocalPacingError(err.message) || isSpotifyRateLimitError(err.message) ? 429 : 500;

    return res.status(statusCode).json({
      error: "Failed to search Spotify",
      details: err.message,
      retryAfterSeconds: getRetrySecondsFromMessage(err.message)
    });
  }
});

module.exports = router;
