import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const LibraryContext = createContext(null);

function getFirstBilledArtistName(artistName = "") {
  return String(artistName)
    .split(/,| & | feat\.? | ft\.? | featuring /i)[0]
    .trim() || "Unknown Artist";
}

function normaliseAlbumFromLocalStorage(album = {}) {
  const title = album.title || album.name || "Unknown Album";
  const artistName = album.artistName || album.firstBilledArtistName || "Unknown Artist";
  const firstBilledArtistName = album.firstBilledArtistName || getFirstBilledArtistName(artistName);
  const firstBilledArtistId = album.firstBilledArtistId || album.artistId || firstBilledArtistName;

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
    genre: album.genre || album.type || "Unknown",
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
      imageUrl: album.artistImage || null,
      discographyCompletion: 0,
      albumIds: []
    };

    existingArtist.albumIds = Array.from(new Set([...existingArtist.albumIds, album.id]));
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
  const [localLibraryLastUpdated, setLocalLibraryLastUpdated] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("album-name");
  const [viewMode, setViewMode] = useState("grid");
  const [albumsPerRow, setAlbumsPerRow] = useState(4);
  const [showAlbumNames, setShowAlbumNames] = useState(true);
  const [showArtistNames, setShowArtistNames] = useState(true);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const hasLoadedLibrary = useRef(false);

  async function loadLocalLibrary() {
    try {
      const response = await fetch("http://127.0.0.1:5050/api/local-data/library");
      const savedLibrary = await response.json();

      if (!response.ok) {
        throw new Error(savedLibrary.details || savedLibrary.error || "Failed to load local library");
      }

      const localAlbums = Object.values(savedLibrary.albums || {}).map(normaliseAlbumFromLocalStorage);
      setAlbums(localAlbums);
      setArtists(buildArtistsFromAlbums(localAlbums));
      setLocalLibraryLastUpdated(savedLibrary.lastUpdated || null);

      return localAlbums;
    } catch (err) {
      setLibraryError(err.message);
      return [];
    }
  }

  async function saveLocalLibrary(nextAlbums) {
    const normalisedAlbums = nextAlbums.map(normaliseAlbumFromLocalStorage);
    const albumsById = normalisedAlbums.reduce((albumMap, album) => {
      albumMap[album.id] = album;
      return albumMap;
    }, {});

    const response = await fetch("http://127.0.0.1:5050/api/local-data/library", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        albums: albumsById
      })
    });

    const savedLibrary = await response.json();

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

      const response = await fetch(`http://127.0.0.1:5050/api/albums/saved?${query.toString()}`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Failed to load saved albums");
      }

      const data = await response.json();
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

  useEffect(() => {
    if (hasLoadedLibrary.current) return;

    hasLoadedLibrary.current = true;
    loadLocalLibrary();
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
      localLibraryLastUpdated,
      loadLocalLibrary,
      saveLocalLibrary,
      loadSavedAlbums,
      loadFullLibrary,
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