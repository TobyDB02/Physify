const express = require("express");
const {
  getSavedAlbums,
  getAlbumById,
  getAlbumTracks
} = require("../services/spotifyApiService");

const router = express.Router();

function getFirstBilledArtist(artists = []) {
  return artists?.[0] || null;
}

function mapSpotifyAlbum(album) {
  const firstBilledArtist = getFirstBilledArtist(album.artists);
  const artistName = album.artists?.map((artist) => artist.name).join(", ") || "Unknown Artist";

  return {
    id: album.id,
    title: album.name,
    artistName,
    artistId: firstBilledArtist?.id || null,
    firstBilledArtistId: firstBilledArtist?.id || null,
    firstBilledArtistName: firstBilledArtist?.name || artistName,
    releaseDate: album.release_date,
    totalTracks: album.total_tracks,
    coverImage: album.images?.[0]?.url || null,
    spotifyUrl: album.external_urls?.spotify || null,
    uri: album.uri || `spotify:album:${album.id}`,
    contextUri: album.uri || `spotify:album:${album.id}`,
    genre: album.genres?.[0] || "Unknown",
    completionPercentage: 0,
    songs: []
  };
}

function mapSpotifyTrack(track) {
  const firstBilledArtist = getFirstBilledArtist(track.artists);
  const artistName = track.artists?.map((artist) => artist.name).join(", ") || null;

  return {
    id: track.id,
    title: track.name,
    artistName,
    artistId: firstBilledArtist?.id || null,
    firstBilledArtistId: firstBilledArtist?.id || null,
    firstBilledArtistName: firstBilledArtist?.name || artistName,
    uri: track.uri,
    durationMs: track.duration_ms,
    durationSeconds: Math.round((track.duration_ms || 0) / 1000),
    trackNumber: track.track_number,
    discNumber: track.disc_number,
    albumName: track.album?.name || null,
    coverImage: track.album?.images?.[0]?.url || null,
    spotifyUrl: track.external_urls?.spotify || null,
    playCount: 0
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

router.get("/saved", async (req, res) => {
  const requestedLimit = Number(req.query.limit) || 20;
  const safeLimit = Math.min(Math.max(requestedLimit, 1), 50);
  const fetchAll = req.query.all === "true";
  const albums = [];

  try {
    if (!fetchAll) {
      const offset = Number(req.query.offset) || 0;
      const data = await getSavedAlbums(safeLimit, offset);

      const items = data.items || [];

      return res.json({
        total: data.total || items.length,
        limit: data.limit || safeLimit,
        offset: data.offset || offset,
        albums: items.map((item) => mapSpotifyAlbum(item.album))
      });
    }

    let offset = 0;
    let total = 0;
    const spotifyLimit = safeLimit;

    do {
      const data = await getSavedAlbums(spotifyLimit, offset);

      const items = data.items || [];

      if (!items.length) {
        break;
      }

      total = data.total || items.length;

      albums.push(...items.map((item) => mapSpotifyAlbum(item.album)));
      offset += items.length;
    } while (albums.length < total);

    return res.json({
      total,
      limit: spotifyLimit,
      offset: 0,
      albums
    });
  } catch (err) {
    const statusCode = isLocalPacingError(err.message) || isSpotifyRateLimitError(err.message) ? 429 : 500;

    return res.status(statusCode).json({
      error: "Failed to fetch saved Spotify albums",
      details: err.message,
      retryAfterSeconds: getRetrySecondsFromMessage(err.message)
    });
  }
});

router.get("/:albumId", async (req, res) => {
  const { albumId } = req.params;

  try {
    const album = await getAlbumById(albumId);
    const mappedAlbum = mapSpotifyAlbum(album);

    try {
      const tracks = await getAlbumTracks(albumId, 50, 0);

      return res.json({
        ...mappedAlbum,
        songs: (tracks.items || []).map((track) => ({
          ...mapSpotifyTrack(track),
          albumId: mappedAlbum.id,
          albumName: mappedAlbum.title,
          coverImage: track.album?.images?.[0]?.url || mappedAlbum.coverImage,
          firstBilledArtistId: mapSpotifyTrack(track).firstBilledArtistId || mappedAlbum.firstBilledArtistId,
          firstBilledArtistName: mapSpotifyTrack(track).firstBilledArtistName || mappedAlbum.firstBilledArtistName
        })),
        trackListStatus: "loaded"
      });
    } catch (trackErr) {
      const retryAfterSeconds = getRetrySecondsFromMessage(trackErr.message);

      if (isLocalPacingError(trackErr.message)) {
        return res.status(200).json({
          ...mappedAlbum,
          songs: [],
          trackListStatus: "paced-locally",
          trackListMessage: trackErr.message,
          retryAfterSeconds
        });
      }

      if (isSpotifyRateLimitError(trackErr.message)) {
        return res.status(200).json({
          ...mappedAlbum,
          songs: [],
          trackListStatus: "rate-limited",
          trackListMessage: trackErr.message,
          retryAfterSeconds
        });
      }

      throw trackErr;
    }
  } catch (err) {
    const statusCode = isLocalPacingError(err.message) || isSpotifyRateLimitError(err.message) ? 429 : 500;

    return res.status(statusCode).json({
      error: "Failed to fetch Spotify album",
      details: err.message,
      retryAfterSeconds: getRetrySecondsFromMessage(err.message)
    });
  }
});

module.exports = router;
