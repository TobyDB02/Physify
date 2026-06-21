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

let genreSyncProgressState = {
  phase: "idle",
  totalArtists: 0,
  artistsSynced: 0,
  currentArtistName: "",
  startedAt: null,
  completedAt: null
};

function setGenreSyncProgressState(nextProgress = {}) {
  genreSyncProgressState = {
    ...genreSyncProgressState,
    ...nextProgress
  };
}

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

function normaliseGenreValue(value = "") {
  return String(value).trim();
}

function isUsableGenre(value = "") {
  const genre = normaliseGenreValue(value);

  return genre.length > 0 && genre.toLowerCase() !== "unknown";
}

function getStoredAlbumGenres(album = {}) {
  const genres = [];

  if (Array.isArray(album.genres)) {
    album.genres.forEach((genre) => {
      if (isUsableGenre(genre)) {
        genres.push(normaliseGenreValue(genre));
      }
    });
  }

  if (isUsableGenre(album.genre)) {
    genres.unshift(normaliseGenreValue(album.genre));
  }

  return Array.from(new Set(genres));
}

function hasStoredAlbumGenre(album = {}) {
  return getStoredAlbumGenres(album).length > 0;
}

function getGenreSyncPlanForAlbums(albums = []) {
  const albumsMissingGenres = albums.filter((album) => !hasStoredAlbumGenre(album));
  const artists = albumsMissingGenres.reduce((artistMap, album) => {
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
  const tracksToCheck = albumsMissingGenres.reduce((total, album) => {
    if (Array.isArray(album.songs)) {
      return total + album.songs.length;
    }

    return total + (Number(album.totalTracks) || 0);
  }, 0);

  return {
    totalAlbums: albums.length,
    albumsAlreadySynced: albums.length - albumsMissingGenres.length,
    albumsToSync: albumsMissingGenres.length,
    tracksToCheck,
    artistsToSync: Array.from(artists.values())
  };
}

function findLocalAlbumById(library = {}, albumId = "") {
  const savedAlbums = library.albums || {};
  const albumList = Array.isArray(savedAlbums)
    ? savedAlbums
    : Object.values(savedAlbums);

  return albumList.find((album) => {
    return album.id === albumId ||
      album.albumId === albumId ||
      album.uri === `spotify:album:${albumId}` ||
      album.contextUri === `spotify:album:${albumId}`;
  }) || null;
}

async function getFallbackArtistGenres(album = {}) {
  const artistName = album.firstBilledArtistName || album.artistName;

  if (!artistName) {
    return [];
  }

  try {
    const genres = await getLastFmArtistTags(artistName);

    return Array.isArray(genres) ? genres.filter(isUsableGenre) : [];
  } catch (err) {
    console.log(`[albumRoutes] Album page Last.fm fallback skipped for ${artistName}: ${err.message}`);
    return [];
  }
}

async function resolveAlbumGenresForAlbumPage(mappedAlbum = {}, localAlbum = null) {
  const localGenres = getStoredAlbumGenres(localAlbum || {});

  if (localGenres.length > 0) {
    return {
      genres: localGenres,
      genre: localGenres[0],
      genreSource: "local-library"
    };
  }

  const mappedGenres = getStoredAlbumGenres(mappedAlbum);

  if (mappedGenres.length > 0) {
    return {
      genres: mappedGenres,
      genre: mappedGenres[0],
      genreSource: "spotify-album"
    };
  }

  const fallbackGenres = await getFallbackArtistGenres(mappedAlbum);

  if (fallbackGenres.length > 0) {
    return {
      genres: fallbackGenres,
      genre: fallbackGenres[0],
      genreSource: "lastfm-fallback"
    };
  }

  return {
    genres: [],
    genre: "Unknown",
    genreSource: "unknown"
  };
}

async function getArtistGenreMapForAlbums(albums = []) {
  const syncPlan = getGenreSyncPlanForAlbums(albums);
  const artistGenreMap = {};
  const artistsToSync = syncPlan.artistsToSync;

  console.log(`[albumRoutes] Starting genre sync for ${artistsToSync.length} artist(s). ${syncPlan.albumsAlreadySynced} album(s) already have stored genres.`);
  setGenreSyncProgressState({
    phase: artistsToSync.length > 0 ? "syncing" : "complete",
    totalArtists: artistsToSync.length,
    artistsSynced: 0,
    currentArtistName: "",
    startedAt: Date.now(),
    completedAt: null
  });

  for (let index = 0; index < artistsToSync.length; index += 1) {
    const artist = artistsToSync[index];

    setGenreSyncProgressState({
      phase: "syncing",
      totalArtists: artistsToSync.length,
      artistsSynced: index,
      currentArtistName: artist.name
    });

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

    setGenreSyncProgressState({
      phase: "syncing",
      totalArtists: artistsToSync.length,
      artistsSynced: index + 1,
      currentArtistName: artist.name
    });

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  setGenreSyncProgressState({
    phase: "complete",
    totalArtists: artistsToSync.length,
    artistsSynced: artistsToSync.length,
    currentArtistName: "",
    completedAt: Date.now()
  });

  console.log("[albumRoutes] Genre sync finished.");
  return artistGenreMap;
}

function enrichAlbumsWithArtistGenres(albums = [], artistGenreMap = {}) {
  return albums.map((album) => {
    const storedGenres = getStoredAlbumGenres(album);

    if (storedGenres.length > 0) {
      return {
        ...album,
        genres: storedGenres,
        genre: storedGenres[0]
      };
    }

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

router.get("/sync-genres/progress", (req, res) => {
  return res.json(genreSyncProgressState);
});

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

router.get("/sync-genres/preview", async (req, res) => {
  try {
    const library = await readLibrary();
    const savedAlbums = library.albums || {};
    const albumList = Array.isArray(savedAlbums)
      ? savedAlbums
      : Object.values(savedAlbums);
    const syncPlan = getGenreSyncPlanForAlbums(albumList);

    setGenreSyncProgressState({
      phase: "planning",
      totalArtists: syncPlan.artistsToSync.length,
      artistsSynced: 0,
      currentArtistName: "",
      startedAt: null,
      completedAt: null
    });

    return res.json({
      phase: "planning",
      totalAlbums: syncPlan.totalAlbums,
      albumsAlreadySynced: syncPlan.albumsAlreadySynced,
      albumsToSync: syncPlan.albumsToSync,
      tracksToCheck: syncPlan.tracksToCheck,
      artistsToSync: syncPlan.artistsToSync.length,
      message: syncPlan.albumsToSync > 0
        ? `Checking ${syncPlan.albumsToSync} album(s), ${syncPlan.tracksToCheck} track(s), and ${syncPlan.artistsToSync.length} artist(s) before syncing.`
        : "No local library albums need genre syncing."
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to preview Spotify artist genre sync",
      details: err.message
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
      setGenreSyncProgressState({
        phase: "complete",
        totalArtists: 0,
        artistsSynced: 0,
        currentArtistName: "",
        completedAt: Date.now()
      });

      return res.json({
        total: 0,
        albums: [],
        message: "No local library albums found to sync genres for."
      });
    }

    const syncPlan = getGenreSyncPlanForAlbums(albumList);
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
      phase: "complete",
      total: enrichedAlbums.length,
      totalAlbums: syncPlan.totalAlbums,
      albumsAlreadySynced: syncPlan.albumsAlreadySynced,
      albumsToSync: syncPlan.albumsToSync,
      tracksToCheck: syncPlan.tracksToCheck,
      artistsSynced: syncPlan.artistsToSync.length,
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
    const library = await readLibrary();
    const localAlbum = findLocalAlbumById(library, albumId);
    const album = await getAlbumById(albumId);
    const mappedAlbum = mapSpotifyAlbum(album);
    const resolvedGenreData = await resolveAlbumGenresForAlbumPage(mappedAlbum, localAlbum);
    const resolvedAlbum = {
      ...mappedAlbum,
      genres: resolvedGenreData.genres,
      genre: resolvedGenreData.genre,
      genreSource: resolvedGenreData.genreSource
    };

    try {
      const tracks = await getAlbumTracks(albumId, 50, 0);

      return res.json({
        ...resolvedAlbum,
        songs: (tracks.items || []).map((track) => ({
          ...mapSpotifyTrack(track),
          albumId: resolvedAlbum.id,
          albumName: resolvedAlbum.title,
          coverImage: track.album?.images?.[0]?.url || resolvedAlbum.coverImage,
          firstBilledArtistId: mapSpotifyTrack(track).firstBilledArtistId || resolvedAlbum.firstBilledArtistId,
          firstBilledArtistName: mapSpotifyTrack(track).firstBilledArtistName || resolvedAlbum.firstBilledArtistName
        })),
        trackListStatus: "loaded"
      });
    } catch (trackErr) {
      const retryAfterSeconds = getRetrySecondsFromMessage(trackErr.message);

      if (isLocalPacingError(trackErr.message)) {
        return res.status(200).json({
          ...resolvedAlbum,
          songs: [],
          trackListStatus: "paced-locally",
          trackListMessage: trackErr.message,
          retryAfterSeconds
        });
      }

      if (isSpotifyRateLimitError(trackErr.message)) {
        return res.status(200).json({
          ...resolvedAlbum,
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
