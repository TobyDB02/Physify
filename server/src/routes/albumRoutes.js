const express = require("express");
const {
  getSavedAlbums,
  getAlbumById,
  getAlbumTracks
} = require("../services/spotifyApiService");

const {
  readLibrary,
  writeLibrary
} = require("../services/localJsonDatabaseService");
const { getLastFmArtistTags } = require("../services/lastfmApiService");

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



async function getArtistGenreMapForAlbums(albums = []) {
  const artists = albums.reduce((artistMap, album) => {
    const artistId = album.firstBilledArtistId || album.artistId || null;
    const artistName = album.firstBilledArtistName || album.artistName || null;
    const artistKey = artistId || artistName;

    if (!artistKey || !artistName) return artistMap;

    artistMap.set(artistKey, {
      id: artistId,
      name: artistName
    });

    return artistMap;
  }, new Map());
  const artistGenreMap = {};
  const artistsToSync = Array.from(artists.values());

  console.log(`[albumRoutes] Starting genre sync for ${artistsToSync.length} artist(s).`);

  for (let index = 0; index < artistsToSync.length; index += 1) {
    const artist = artistsToSync[index];

    console.log(`[albumRoutes] Syncing genres ${index + 1}/${artistsToSync.length}: ${artist.name}`);

    try {
      const genres = await getLastFmArtistTags(artist.name);

      if (artist.id) {
        artistGenreMap[artist.id] = genres;
      }

      artistGenreMap[artist.name] = genres;

      console.log(`[albumRoutes] Synced Last.fm tags ${index + 1}/${artistsToSync.length}: ${artist.name} -> ${genres.length ? genres.join(", ") : "Unknown"}`);
    } catch (err) {
      console.log(`[albumRoutes] Genre sync skipped ${artist.name}: ${err.message}`);

      if (artist.id) {
        artistGenreMap[artist.id] = [];
      }

      artistGenreMap[artist.name] = [];
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }


  console.log("[albumRoutes] Genre sync finished.");
  return artistGenreMap;
}

function enrichAlbumsWithArtistGenres(albums = [], artistGenreMap = {}) {
  return albums.map((album) => {
    const artistGenres = artistGenreMap[album.firstBilledArtistId] ||
      artistGenreMap[album.artistId] ||
      artistGenreMap[album.firstBilledArtistName] ||
      artistGenreMap[album.artistName] ||
      [];

    return {
      ...album,
      genres: artistGenres,
      genre: artistGenres[0] || album.genre || "Unknown"
    };
  });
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

router.post("/sync-genres", async (req, res) => {
  try {
    const library = await readLibrary();
    const savedAlbums = library.albums || {};
    const albumList = Array.isArray(savedAlbums)
      ? savedAlbums
      : Object.values(savedAlbums);

    if (albumList.length === 0) {
      return res.json({
        total: 0,
        albums: [],
        message: "No local library albums found to sync genres for."
      });
    }

    const artistGenreMap = await getArtistGenreMapForAlbums(albumList);
    const enrichedAlbums = enrichAlbumsWithArtistGenres(albumList, artistGenreMap);
    const enrichedAlbumsById = enrichedAlbums.reduce((albumMap, album) => {
      const albumId = album.id || album.albumId || album.uri || album.title || album.name;

      if (!albumId) return albumMap;

      albumMap[albumId] = album;
      return albumMap;
    }, {});

    const savedLibrary = await writeLibrary({
      ...library,
      albums: enrichedAlbumsById
    });

    return res.json({
      total: enrichedAlbums.length,
      albums: enrichedAlbums,
      library: savedLibrary
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to sync Spotify artist genres",
      details: err.message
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
