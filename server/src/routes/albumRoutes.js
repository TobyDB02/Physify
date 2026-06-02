const express = require("express");
const {
  getSavedAlbums,
  getAlbumById,
  getAlbumTracks
} = require("../services/spotifyApiService");

const router = express.Router();

function mapSpotifyAlbum(album) {
  return {
    id: album.id,
    title: album.name,
    artistName: album.artists?.map((artist) => artist.name).join(", ") || "Unknown Artist",
    artistId: album.artists?.[0]?.id || null,
    releaseDate: album.release_date,
    totalTracks: album.total_tracks,
    coverImage: album.images?.[0]?.url || null,
    spotifyUrl: album.external_urls?.spotify || null,
    genre: album.genres?.[0] || "Unknown",
    completionPercentage: 0,
    songs: []
  };
}

function mapSpotifyTrack(track) {
  return {
    id: track.id,
    title: track.name,
    durationMs: track.duration_ms,
    durationSeconds: Math.round((track.duration_ms || 0) / 1000),
    trackNumber: track.track_number,
    discNumber: track.disc_number,
    spotifyUrl: track.external_urls?.spotify || null,
    playCount: 0
  };
}

router.get("/saved", async (req, res) => {
  const requestedLimit = Number(req.query.limit) || 50;
  const fetchAll = req.query.all !== "false";
  const albums = [];

  try {
    if (!fetchAll) {
      const offset = Number(req.query.offset) || 0;
      const data = await getSavedAlbums(requestedLimit, offset);

      return res.json({
        total: data.total,
        limit: data.limit,
        offset: data.offset,
        albums: data.items.map((item) => mapSpotifyAlbum(item.album))
      });
    }

    let offset = 0;
    let total = 0;
    const spotifyLimit = Math.min(Math.max(requestedLimit, 1), 50);

    do {
      console.log("Fetching saved albums:", {
        limit: spotifyLimit,
        offset,
        currentAlbums: albums.length,
        total
      });

      const data = await getSavedAlbums(spotifyLimit, offset);

      if (!data.items.length) {
        break;
      }

      total = data.total;

      albums.push(...data.items.map((item) => mapSpotifyAlbum(item.album)));
      offset += data.items.length;
    } while (albums.length < total);

    return res.json({
      total,
      limit: spotifyLimit,
      offset: 0,
      albums
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to fetch saved Spotify albums",
      details: err.message
    });
  }
});

router.get("/:albumId", async (req, res) => {
  const { albumId } = req.params;

  try {
    const album = await getAlbumById(albumId);
    const tracks = await getAlbumTracks(albumId, 50, 0);

    const mappedAlbum = mapSpotifyAlbum(album);

    return res.json({
      ...mappedAlbum,
      songs: tracks.items.map(mapSpotifyTrack)
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to fetch Spotify album",
      details: err.message
    });
  }
});

module.exports = router;
