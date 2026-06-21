import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const LibraryContext = createContext(null);

const API_BASE_URL = "http://127.0.0.1:5050/api";

async function readJsonResponse(response, fallbackMessage = "Request failed") {
  const responseText = await response.text();

  if (!responseText) {
    return {};
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error(`${fallbackMessage}: server returned invalid JSON: ${responseText.slice(0, 120)}`);
  }
}

function buildCacheBustedUrl(path) {
  return `${API_BASE_URL}${path}?t=${Date.now()}`;
}

function getFirstBilledArtistName(artistName = "") {
  return String(artistName)
    .split(/,| & | feat\.? | ft\.? | featuring /i)[0]
    .trim() || "Unknown Artist";
}

function normaliseGenreKey(value = "") {
  return String(value).toLowerCase().replace(/[^a-z]/g, "");
}

function normaliseAlbumFromLocalStorage(album = {}) {
  const title = album.title || album.name || "Unknown Album";
  const artistName = album.artistName || album.firstBilledArtistName || "Unknown Artist";
  const firstBilledArtistName = album.firstBilledArtistName || getFirstBilledArtistName(artistName);
  const firstBilledArtistId = album.firstBilledArtistId || album.artistId || firstBilledArtistName;
  const rawGenres = Array.isArray(album.genres) && album.genres.length > 0
    ? album.genres
    : [album.genre].filter(Boolean);
  const genres = Array.from(new Set(rawGenres.map(normaliseGenreKey).filter(Boolean)));

  return {
    ...album,
    id: album.id || album.albumId || album.uri || title,
    albumId: album.albumId || album.id || album.uri || title,
    title,
    name: title,
    artistName,
    artistId: album.artistId || firstBilledArtistId,
    firstBilledArtistId,
    firstBilledArtistName,
    genres,
    genre: genres[0] || normaliseGenreKey(album.type) || "Unknown",
    coverImage: album.coverImage || album.imageUrl || null,
    uri: album.uri || (album.id ? `spotify:album:${album.id}` : null),
    spotifyUrl: album.spotifyUrl || null,
    releaseDate: album.releaseDate || null,
    totalTracks: Number(album.totalTracks) || album.songs?.length || 0,
    listened: Boolean(album.listened),
    completionPercentage: Number(album.completionPercentage) || 0,
    songs: album.songs || []
  };
}

function buildArtistsFromAlbums(albums = []) {
  const artistsById = new Map();

  albums.forEach((album) => {
    const artistId = album.firstBilledArtistId || album.artistId || album.firstBilledArtistName || album.artistName;
    const artistName = album.firstBilledArtistName || album.artistName || "Unknown Artist";

    if (!artistId) return;

    const existingArtist = artistsById.get(artistId) || {
      id: artistId,
      name: artistName,
      followed: true,
      genres: [],
      imageUrl: album.artistImage || album.artistImageUrl || null,
      discographyCompletion: 0,
      albumIds: []
    };

    existingArtist.albumIds = Array.from(new Set([...existingArtist.albumIds, album.id]));
    existingArtist.genres = Array.from(new Set([
      ...existingArtist.genres,
      ...(Array.isArray(album.genres) ? album.genres.map(normaliseGenreKey) : []),
      ...(album.genre && album.genre !== "Unknown" ? [normaliseGenreKey(album.genre)] : [])
    ].filter(Boolean)));
    artistsById.set(artistId, existingArtist);
  });

  return Array.from(artistsById.values()).map((artist) => ({
    ...artist,
    totalAlbums: artist.albumIds.length
  }));
}

function LibraryProvider({ children }) {
  const [albums, setAlbums] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [artists, setArtists] = useState([]);
  const [genreTree, setGenreTree] = useState({});
  const [localLibraryLastUpdated, setLocalLibraryLastUpdated] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("album-name");
  const [viewMode, setViewMode] = useState("grid");
  const [albumsPerRow, setAlbumsPerRow] = useState(4);
  const [showAlbumNames, setShowAlbumNames] = useState(true);
  const [showArtistNames, setShowArtistNames] = useState(true);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const [genreSyncProgress, setGenreSyncProgress] = useState({
    phase: "idle",
    message: "",
    totalAlbums: 0,
    albumsAlreadySynced: 0,
    albumsToSync: 0,
    tracksToCheck: 0,
    artistsToSync: 0,
    artistsSynced: 0,
    estimatedSeconds: null,
    startedAt: null
  });
  const hasLoadedLibrary = useRef(false);

  async function loadLocalLibrary() {
    try {
      const response = await fetch(buildCacheBustedUrl("/local-data/library"), {
        cache: "no-store"
      });
      const savedLibrary = await readJsonResponse(response, "Failed to load local library");

      if (!response.ok) {
        throw new Error(savedLibrary.details || savedLibrary.error || "Failed to load local library");
      }

      const localAlbums = Object.values(savedLibrary.albums || {}).map(normaliseAlbumFromLocalStorage);
      setAlbums(localAlbums);
      setArtists(buildArtistsFromAlbums(localAlbums));
      setLocalLibraryLastUpdated(savedLibrary.lastUpdated || null);
      setLibraryError("");

      return localAlbums;
    } catch (err) {
      setLibraryError(err.message);
      return [];
    }
  }

  async function loadGenreTree() {
    try {
      const response = await fetch(buildCacheBustedUrl("/local-data/genre-tree"), {
        cache: "no-store"
      });
      const loadedGenreTree = await readJsonResponse(response, "Failed to load genre tree");

      if (!response.ok) {
        throw new Error(loadedGenreTree.details || loadedGenreTree.error || "Failed to load genre tree");
      }

      setGenreTree(loadedGenreTree || {});
      return loadedGenreTree || {};
    } catch (err) {
      console.error(err);
      setGenreTree({});
      return {};
    }
  }

  async function saveLocalLibrary(nextAlbums) {
    const normalisedAlbums = nextAlbums.map(normaliseAlbumFromLocalStorage);
    const albumsById = normalisedAlbums.reduce((albumMap, album) => {
      albumMap[album.id] = album;
      return albumMap;
    }, {});

    const response = await fetch(`${API_BASE_URL}/local-data/library`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        albums: albumsById
      })
    });

    const savedLibrary = await readJsonResponse(response, "Failed to save local library");

    if (!response.ok) {
      throw new Error(savedLibrary.details || savedLibrary.error || "Failed to save local library");
    }

    setLocalLibraryLastUpdated(savedLibrary.lastUpdated || null);
    return savedLibrary;
  }

  async function loadSavedAlbums({ fetchAll = false, limit = 20, saveToLocal = false } = {}) {
    if (libraryLoading) return;
    setLibraryLoading(true);
    setLibraryError("");

    try {
      const query = new URLSearchParams({
        all: String(fetchAll),
        limit: String(limit)
      });

      const response = await fetch(`${API_BASE_URL}/albums/saved?${query.toString()}`, {
        cache: "no-store"
      });

      const data = await readJsonResponse(response, "Failed to load saved albums");

      if (!response.ok) {
        throw new Error(data?.details || data?.error || "Failed to load saved albums");
      }

      const spotifyAlbums = (data.albums || []).map(normaliseAlbumFromLocalStorage);
      setAlbums(spotifyAlbums);
      setArtists(buildArtistsFromAlbums(spotifyAlbums));

      if (saveToLocal) {
        await saveLocalLibrary(spotifyAlbums);
      }
    } catch (err) {
      setLibraryError(err.message);
      const localAlbums = await loadLocalLibrary();
      setAlbums((previousAlbums) => previousAlbums.length > 0 ? previousAlbums : localAlbums);
    } finally {
      setLibraryLoading(false);
    }
  }

  function loadFullLibrary() {
    return loadSavedAlbums({ fetchAll: true, limit: 50, saveToLocal: true });
  }

function getEstimatedGenreSyncSeconds(syncPlan = {}) {
  const artistsToSync = Number(syncPlan.artistsToSync) || 0;

  if (artistsToSync <= 0) {
    return 0;
  }

  return Math.max(5, Math.ceil(artistsToSync * 1.25));
}

  async function syncLibraryGenres() {
    if (libraryLoading) return;
    setLibraryLoading(true);
    setLibraryError("");
    setGenreSyncProgress({
      phase: "planning",
      message: "Checking sync size...",
      totalAlbums: 0,
      albumsAlreadySynced: 0,
      albumsToSync: 0,
      tracksToCheck: 0,
      artistsToSync: 0,
      artistsSynced: 0,
      estimatedSeconds: null,
      startedAt: null
    });

    let genreSyncProgressTimer = null;
    let isGenreSyncPolling = false;

    try {
      const previewResponse = await fetch(`${API_BASE_URL}/albums/sync-genres/preview`, {
        cache: "no-store"
      });
      const previewData = await readJsonResponse(previewResponse, "Failed to preview library genre sync");

      if (!previewResponse.ok) {
        throw new Error(previewData.details || previewData.error || "Failed to preview library genre sync");
      }

      const estimatedSeconds = getEstimatedGenreSyncSeconds(previewData);

      setGenreSyncProgress({
        phase: previewData.albumsToSync > 0 ? "syncing" : "complete",
        message: previewData.albumsToSync > 0
          ? `Syncing ${previewData.artistsToSync} artist(s) across ${previewData.albumsToSync} album(s)...`
          : previewData.message || "No albums need genre syncing.",
        totalAlbums: previewData.totalAlbums || 0,
        albumsAlreadySynced: previewData.albumsAlreadySynced || 0,
        albumsToSync: previewData.albumsToSync || 0,
        tracksToCheck: previewData.tracksToCheck || 0,
        artistsToSync: previewData.artistsToSync || 0,
        artistsSynced: 0,
        estimatedSeconds,
        startedAt: previewData.albumsToSync > 0 ? Date.now() : null
      });

      if (!previewData.albumsToSync) {
        return albums;
      }

      const updateGenreSyncProgress = async () => {
        if (isGenreSyncPolling) return;
        isGenreSyncPolling = true;

        try {
          const progressResponse = await fetch(`${API_BASE_URL}/albums/sync-genres/progress?t=${Date.now()}`, {
            cache: "no-store",
            headers: {
              "Cache-Control": "no-cache"
            }
          });
          const progressData = await readJsonResponse(progressResponse, "Failed to read genre sync progress");

          if (!progressResponse.ok) return;

          setGenreSyncProgress((previousProgress) => {
            const totalArtists = Number(progressData.totalArtists) || previousProgress.artistsToSync || 0;
            const artistsSynced = Number(progressData.artistsSynced) || 0;
            const currentArtistName = progressData.currentArtistName || "";
            const progressMessage = currentArtistName
              ? `Syncing ${currentArtistName} (${artistsSynced}/${totalArtists} artist(s))...`
              : `Syncing ${artistsSynced}/${totalArtists} artist(s)...`;

            console.log("[LibraryContext] Genre sync progress", {
              phase: progressData.phase,
              artistsSynced,
              totalArtists,
              currentArtistName
            });

            return {
              ...previousProgress,
              phase: previousProgress.phase === "complete" ? "complete" : "syncing",
              artistsToSync: totalArtists,
              artistsSynced,
              message: totalArtists > 0 ? progressMessage : previousProgress.message
            };
          });
        } catch (err) {
          console.warn("[LibraryContext] Genre sync progress polling failed", err);
        } finally {
          isGenreSyncPolling = false;
        }
      };

      await updateGenreSyncProgress();
      genreSyncProgressTimer = window.setInterval(updateGenreSyncProgress, 250);

      const response = await fetch(`${API_BASE_URL}/albums/sync-genres`, {
        method: "POST",
        cache: "no-store"
      });

      const data = await readJsonResponse(response, "Failed to sync library genres");

      if (!response.ok) {
        throw new Error(data.details || data.error || "Failed to sync library genres");
      }

      const rawSyncedAlbums = Array.isArray(data.albums) && data.albums.length > 0
        ? data.albums
        : Object.values(data.library?.albums || {});
      const syncedAlbums = rawSyncedAlbums.map(normaliseAlbumFromLocalStorage);

      if (syncedAlbums.length === 0) {
        setGenreSyncProgress((previousProgress) => ({
          ...previousProgress,
          phase: "complete",
          message: "Genre sync finished, but no synced albums were returned.",
          artistsSynced: data.artistsSynced || previousProgress.artistsToSync
        }));
        return albums;
      }

      setAlbums(syncedAlbums);
      setArtists(buildArtistsFromAlbums(syncedAlbums));

      if (data.library?.lastUpdated) {
        setLocalLibraryLastUpdated(data.library.lastUpdated);
      }

      setGenreSyncProgress((previousProgress) => {
        const artistsToSync = data.artistsSynced || previousProgress.artistsToSync;

        return {
          ...previousProgress,
          phase: "complete",
          message: `Genre sync complete. Checked ${artistsToSync} artist(s) across ${data.albumsToSync ?? previousProgress.albumsToSync} album(s).`,
          artistsToSync,
          artistsSynced: artistsToSync,
          estimatedSeconds: 0
        };
      });

      return syncedAlbums;
    } catch (err) {
      setLibraryError(err.message);
      setGenreSyncProgress((previousProgress) => ({
        ...previousProgress,
        phase: "error",
        message: err.message
      }));
      return [];
    } finally {
      if (genreSyncProgressTimer) {
        window.clearInterval(genreSyncProgressTimer);
      }

      setLibraryLoading(false);
    }
  }

  useEffect(() => {
    if (hasLoadedLibrary.current) return;

    hasLoadedLibrary.current = true;
    loadLocalLibrary();
    loadGenreTree();
  }, []);

  const filteredAlbums = useMemo(() => {
    const normalisedQuery = searchQuery.trim().toLowerCase();

    const searchedAlbums = albums.filter((album) => {
      if (!normalisedQuery) return true;

      const matchesAlbum = (album.title || "").toLowerCase().includes(normalisedQuery);
      const matchesArtist = (album.artistName || "").toLowerCase().includes(normalisedQuery);
      const matchesSong = (album.songs || []).some((song) =>
        (song.title || "").toLowerCase().includes(normalisedQuery)
      );

      return matchesAlbum || matchesArtist || matchesSong;
    });

    return [...searchedAlbums].sort((firstAlbum, secondAlbum) => {
      if (sortOption === "artist-name") {
        return (firstAlbum.artistName || "").localeCompare(secondAlbum.artistName || "");
      }

      if (sortOption === "genre") {
        return (firstAlbum.genre || "").localeCompare(secondAlbum.genre || "");
      }

      return (firstAlbum.title || "").localeCompare(secondAlbum.title || "");
    });
  }, [albums, searchQuery, sortOption]);

  const followedArtists = useMemo(
    () => artists.filter((artist) => artist.followed),
    [artists]
  );

  function updateSearchQuery(value) {
    setSearchQuery(value);
  }

  function updateSortOption(value) {
    setSortOption(value);
  }

  function updateViewMode(value) {
    setViewMode(value);
  }

  function followArtist(artistId) {
    setArtists((previousArtists) =>
      previousArtists.map((artist) =>
        artist.id === artistId ? { ...artist, followed: true } : artist
      )
    );
  }

  function unfollowArtist(artistId) {
    setArtists((previousArtists) =>
      previousArtists.map((artist) =>
        artist.id === artistId ? { ...artist, followed: false } : artist
      )
    );
  }

  function resetLibraryFilters() {
    setSearchQuery("");
    setSortOption("album-name");
    setViewMode("grid");
    setAlbumsPerRow(4);
    setShowAlbumNames(true);
    setShowArtistNames(true);
  }

  const value = useMemo(
    () => ({
      albums,
      playlists,
      artists,
      genreTree,
      followedArtists,
      filteredAlbums,
      searchQuery,
      sortOption,
      viewMode,
      albumsPerRow,
      showAlbumNames,
      showArtistNames,
      libraryLoading,
      libraryError,
      genreSyncProgress,
      localLibraryLastUpdated,
      loadLocalLibrary,
      loadGenreTree,
      saveLocalLibrary,
      loadSavedAlbums,
      loadFullLibrary,
      syncLibraryGenres,
      setAlbums,
      setPlaylists,
      setArtists,
      setAlbumsPerRow,
      setShowAlbumNames,
      setShowArtistNames,
      updateSearchQuery,
      updateSortOption,
      updateViewMode,
      followArtist,
      unfollowArtist,
      resetLibraryFilters
    }),
    [
      albums,
      playlists,
      artists,
      genreTree,
      followedArtists,
      filteredAlbums,
      searchQuery,
      sortOption,
      viewMode,
      albumsPerRow,
      showAlbumNames,
      showArtistNames,
      libraryLoading,
      libraryError,
      genreSyncProgress,
      localLibraryLastUpdated
    ]
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

function useLibrary() {
  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error("useLibrary must be used inside a LibraryProvider");
  }

  return context;
}

export { LibraryProvider, useLibrary };