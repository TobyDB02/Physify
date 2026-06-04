import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLibrary } from "../context/LibraryContext.jsx";
import CoverFlow from "../components/Library/CoverFlow";
import AlbumGrid from "../components/Library/AlbumGrid";
import GenreFlow from "../components/Library/GenreFlow";
import LibraryFilters from "../components/Library/LibraryFilters";
import "../styles/library.css";

function Library() {
  const navigate = useNavigate();
  const {
    filteredAlbums,
    searchQuery,
    sortOption,
    viewMode,
    albumsPerRow,
    libraryLoading,
    libraryError,
    loadFullLibrary,
    syncLibraryGenres,
    showAlbumNames,
    showArtistNames,
    updateSearchQuery,
    updateSortOption,
    updateViewMode,
    setAlbumsPerRow,
    setShowAlbumNames,

    setShowArtistNames
  } = useLibrary();

  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [isGenreListOpen, setIsGenreListOpen] = useState(false);
  const [selectedArtistLetter, setSelectedArtistLetter] = useState("all");
  const [selectedListenStatus, setSelectedListenStatus] = useState("all");
  const [selectedCoverFlowAlbumId, setSelectedCoverFlowAlbumId] = useState(null);

  const libraryCooldownMs = 24 * 60 * 60 * 1000;
  const [lastLibraryUpdateAt, setLastLibraryUpdateAt] = useState(() => {
    return Number(window.localStorage.getItem("physifyLastLibraryUpdateAt") || 0);
  });
  const [currentTime, setCurrentTime] = useState(Date.now());

  const isRateLimitError = libraryError.toLowerCase().includes("rate limit") ||
    libraryError.toLowerCase().includes("cooling down");

  const libraryCooldownEndsAt = lastLibraryUpdateAt + libraryCooldownMs;
  const libraryCooldownRemainingMs = Math.max(libraryCooldownEndsAt - currentTime, 0);
  const isLibraryCooldownActive = libraryCooldownRemainingMs > 0;
  const libraryCooldownText = formatCooldownTime(libraryCooldownRemainingMs);

  const libraryFilterAlbums = useMemo(() => {
    return filteredAlbums.filter((album) => {
      const albumGenres = Array.isArray(album.genres) && album.genres.length > 0
        ? album.genres
        : [album.genre].filter(Boolean);
      const matchesGenre =
        viewMode === "genre-flow"
          ? selectedGenres.length === 0 || albumGenres.some((genre) => selectedGenres.includes(genre))
          : selectedGenre === "all" || albumGenres.includes(selectedGenre);
      const artistFirstLetter = album.artistName?.trim()?.charAt(0)?.toUpperCase();
      const matchesArtistLetter = selectedArtistLetter === "all" || artistFirstLetter === selectedArtistLetter;

      const completion = Number(album.completionPercentage || 0);
      const matchesListenStatus =
        selectedListenStatus === "all" ||
        (selectedListenStatus === "listened" && completion === 100) ||
        (selectedListenStatus === "partly-listened" && completion > 0 && completion < 100) ||
        (selectedListenStatus === "new-to-me" && completion === 0);

      return matchesGenre && matchesArtistLetter && matchesListenStatus;
    });
  }, [filteredAlbums, selectedGenre, selectedGenres, selectedArtistLetter, selectedListenStatus, viewMode]);

  useEffect(() => {
    if (viewMode !== "cover-flow") return;

    if (libraryFilterAlbums.length === 0) {
      setSelectedCoverFlowAlbumId(null);
      return;
    }

    const selectedAlbumStillVisible = libraryFilterAlbums.some((album) => {
      return album.id === selectedCoverFlowAlbumId;
    });

    if (!selectedAlbumStillVisible) {
      setSelectedCoverFlowAlbumId(libraryFilterAlbums[0].id);
    }
  }, [libraryFilterAlbums, selectedCoverFlowAlbumId, viewMode]);

  useEffect(() => {
    const countdownTimer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(countdownTimer);
    };
  }, []);

  function formatCooldownTime(milliseconds) {
    if (milliseconds <= 0) return "0s";

    const totalSeconds = Math.ceil(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }

    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }

    return `${seconds}s`;
  }

  async function handleLibraryUpdate(loadLibraryFunction) {
    if (libraryLoading || isLibraryCooldownActive) return;

    const confirmed = window.confirm(
      "You can only update your library ONCE per day, are you sure you would like to do this?"
    );

    if (!confirmed) return;

    const updateStartedAt = Date.now();
    window.localStorage.setItem("physifyLastLibraryUpdateAt", String(updateStartedAt));
    setLastLibraryUpdateAt(updateStartedAt);
    setCurrentTime(updateStartedAt);

    await loadLibraryFunction();
  }

  async function handleGenreSync() {
    if (libraryLoading || isRateLimitError || filteredAlbums.length === 0) return;

    const confirmed = window.confirm(
      "Syncing genres uses additional Spotify API requests. Continue?"
    );

    if (!confirmed) return;

    await syncLibraryGenres();
  }

  function toggleGenreFilter(genre) {
    setSelectedGenres((previousGenres) => {
      if (previousGenres.includes(genre)) {
        return previousGenres.filter((currentGenre) => currentGenre !== genre);
      }

      return [...previousGenres, genre];
    });
  }

  function resetLibraryFilters() {
    setSelectedGenre("all");
    setSelectedGenres([]);
    setIsGenreListOpen(false);
    setSelectedArtistLetter("all");
    setSelectedListenStatus("all");
  }

  return (
    <main className="page library-page">
      <section className="page-header">
        <p className="eyebrow-text">Spotify library</p>
        <h1>Library</h1>
        <p>
          View saved albums, playlists and Physify library modes including grid view, genre flow and cover flow.
        </p>
      </section>

      <section className="library-controls" aria-label="Library controls">
        <input
          className="library-search"
          type="search"
          placeholder="Search by artist, album or song"
          aria-label="Search library"
          value={searchQuery}
          onChange={(event) => updateSearchQuery(event.target.value)}
        />

        <select
          className="library-select"
          aria-label="Sort library"
          value={sortOption}
          onChange={(event) => updateSortOption(event.target.value)}
        >
          <option value="album-name">Sort by album name</option>
          <option value="artist-name">Sort by artist name</option>
          <option value="genre">Sort by genre</option>
        </select>

        <select
          className="library-select"
          aria-label="Choose library view"
          value={viewMode}
          onChange={(event) => updateViewMode(event.target.value)}
        >
          <option value="grid">Grid view</option>
          <option value="genre-flow">Genre flow</option>
          <option value="cover-flow">Cover flow</option>
        </select>

        {viewMode === "grid" && (
          <select
            className="library-select"
            aria-label="Choose albums per row"
            value={albumsPerRow}
            onChange={(event) => setAlbumsPerRow(Number(event.target.value))}
          >
            <option value={2}>2 per row</option>
            <option value={3}>3 per row</option>
            <option value={4}>4 per row</option>
            <option value={5}>5 per row</option>
            <option value={6}>6 per row</option>
          </select>
        )}
      </section>

      <section className="library-load-actions" aria-label="Spotify library loading options">
        <button
          className="primary-button"
          type="button"
          onClick={() => handleLibraryUpdate(loadFullLibrary)}
          disabled={libraryLoading || isRateLimitError || isLibraryCooldownActive}
        >
          Load Full Library
        </button>

        <button
          className="secondary-button"
          type="button"
          onClick={handleGenreSync}
          disabled={libraryLoading || isRateLimitError || filteredAlbums.length === 0}
        >
          Sync Genres
        </button>

        <button
          className="secondary-button"
          type="button"
          onClick={() => navigate("/albums/5ra51AaWF3iVebyhlZ1aqq")}
        >
          Open Test Album
        </button>

        {isLibraryCooldownActive && (
          <p className="library-cooldown-message">
            Library update cooldown active. You can update again in {libraryCooldownText}.
          </p>
        )}

        {libraryLoading && <p className="library-loading-message">Loading Spotify data...</p>}
        {libraryError && (
          <p className="library-error">
            {isRateLimitError
              ? `${libraryError} Existing library results will remain available while Spotify cools down.`
              : libraryError}
          </p>
        )}
      </section>

      <LibraryFilters
        albums={filteredAlbums}
        viewMode={viewMode}
        selectedGenre={selectedGenre}
        selectedGenres={selectedGenres}
        isGenreListOpen={isGenreListOpen}
        selectedArtistLetter={selectedArtistLetter}
        selectedListenStatus={selectedListenStatus}
        onGenreChange={setSelectedGenre}
        onGenreToggle={toggleGenreFilter}
        onGenreListToggle={() => setIsGenreListOpen((previousValue) => !previousValue)}
        onArtistLetterChange={setSelectedArtistLetter}
        onListenStatusChange={setSelectedListenStatus}
        onResetFilters={resetLibraryFilters}
      />

      <section className="library-display-options" aria-label="Album display options">
        <label>
          <input
            type="checkbox"
            checked={showAlbumNames}
            onChange={(event) => setShowAlbumNames(event.target.checked)}
          />
          Show album names
        </label>

        <label>
          <input
            type="checkbox"
            checked={showArtistNames}
            onChange={(event) => setShowArtistNames(event.target.checked)}
          />
          Show artist names
        </label>
      </section>


      <section className="library-placeholder-section">
        <h2>Albums - {libraryFilterAlbums.length}</h2>

        {viewMode === "cover-flow" ? (
          <CoverFlow
            albums={libraryFilterAlbums}
            selectedAlbumId={selectedCoverFlowAlbumId}
            onAlbumSelect={(album) => setSelectedCoverFlowAlbumId(album.id)}
          />
        ) : viewMode === "genre-flow" ? (
          <GenreFlow albums={libraryFilterAlbums} />
        ) : (
          <AlbumGrid
            albums={libraryFilterAlbums}
            albumsPerRow={albumsPerRow}
            showAlbumNames={showAlbumNames}
            showArtistNames={showArtistNames}
          />
        )}
      </section>
    </main>
  );
}

export default Library;