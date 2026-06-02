import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const LibraryContext = createContext(null);

const demoAlbums = [
  {
    id: "album-001",
    title: "Demo Album One",
    artistName: "Demo Artist",
    genre: "Alternative",
    coverImage: null,
    listened: true,
    completionPercentage: 100,
    songs: [
      { id: "song-001", title: "Opening Track", durationSeconds: 214, playCount: 3 },
      { id: "song-002", title: "Second Track", durationSeconds: 188, playCount: 1 },
      { id: "song-003", title: "Final Track", durationSeconds: 242, playCount: 0 }
    ]
  },
  {
    id: "album-002",
    title: "Unplayed Demo Album",
    artistName: "Another Artist",
    genre: "Electronic",
    coverImage: null,
    listened: false,
    completionPercentage: 0,
    songs: [
      { id: "song-004", title: "Pulse", durationSeconds: 201, playCount: 0 },
      { id: "song-005", title: "Signal", durationSeconds: 229, playCount: 0 }
    ]
  },
  {
    id: "album-003",
    title: "Half Heard Record",
    artistName: "Demo Artist",
    genre: "Alternative",
    coverImage: null,
    listened: true,
    completionPercentage: 50,
    songs: [
      { id: "song-006", title: "Part One", durationSeconds: 180, playCount: 2 },
      { id: "song-007", title: "Part Two", durationSeconds: 193, playCount: 0 }
    ]
  }
];

const demoPlaylists = [
  {
    id: "playlist-001",
    name: "Physify Demo Playlist",
    description: "A placeholder playlist for testing the library skeleton.",
    totalMinutesListened: 0
  }
];

const demoArtists = [
  {
    id: "artist-001",
    name: "Demo Artist",
    followed: true,
    genres: ["Alternative"],
    discographyCompletion: 75
  },
  {
    id: "artist-002",
    name: "Another Artist",
    followed: false,
    genres: ["Electronic"],
    discographyCompletion: 0
  }
];

function LibraryProvider({ children }) {
  const [albums, setAlbums] = useState([]);
  const [playlists, setPlaylists] = useState(demoPlaylists);
  const [artists, setArtists] = useState(demoArtists);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("album-name");
  const [viewMode, setViewMode] = useState("grid");
  const [albumsPerRow, setAlbumsPerRow] = useState(4);
  const [showAlbumNames, setShowAlbumNames] = useState(true);
  const [showArtistNames, setShowArtistNames] = useState(true);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const hasLoadedLibrary = useRef(false);

  async function loadSavedAlbums({ fetchAll = false, limit = 20 } = {}) {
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
      setAlbums(data.albums || []);
    } catch (err) {
      setLibraryError(err.message);
      setAlbums((previousAlbums) => previousAlbums.length > 0 ? previousAlbums : demoAlbums);
    } finally {
      setLibraryLoading(false);
    }
  }

  function loadFullLibrary() {
    return loadSavedAlbums({ fetchAll: true, limit: 50 });
  }

  function loadPreviewLibrary() {
    return loadSavedAlbums({ fetchAll: false, limit: 20 });
  }

  useEffect(() => {
    if (hasLoadedLibrary.current) return;

    hasLoadedLibrary.current = true;
    loadPreviewLibrary();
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
      loadSavedAlbums,
      loadFullLibrary,
      loadPreviewLibrary,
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
      libraryError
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