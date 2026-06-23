import { useEffect, useMemo, useState } from "react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { useProgression } from "../context/ProgressionContext";

import CoverFlow from "../components/Library/CoverFlow";
import AlbumGrid from "../components/Library/AlbumGrid";
import GenreFlow from "../components/Library/GenreFlow";
import LibraryFilters from "../components/Library/LibraryFilters";
import { getAlbumCompletionPercentage, getAlbumId, getAlbumsForDisplay } from "../utils/albumUtils.js";
import "../styles/library.css";


function getGenreSyncProgressPercent(progress = {}, elapsedMs = 0) {
  const phase = progress?.phase || "idle";

  if (phase === "planning") {
    return 3;
  }

  if (phase === "complete") {
    return 100;
  }

  if (phase === "error") {
    return 100;
  }

  if (phase !== "syncing") {
    return 0;
  }

  const totalArtists = Number(progress.artistsToSync) || 0;

  if (totalArtists <= 0) {
    return 3;
  }

  const expectedDurationMs = totalArtists * 1000;
  return Math.min(96, Math.max(3, Math.round((elapsedMs / expectedDurationMs) * 100)));
}

function Library() {
  const {
    filteredAlbums,
    searchQuery,
    sortOption,
    viewMode,
    albumsPerRow,
    libraryLoading,
    libraryError,
    genreSyncProgress,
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

  const { albumProgress = {} } = useProgression();

  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [isGenreListOpen, setIsGenreListOpen] = useState(false);
  const [selectedArtistLetter, setSelectedArtistLetter] = useState("all");
  const [selectedListenStatus, setSelectedListenStatus] = useState("all");
  const [selectedCoverFlowAlbumId, setSelectedCoverFlowAlbumId] = useState(null);
  const [genreSyncElapsedMs, setGenreSyncElapsedMs] = useState(0);

  const libraryCooldownMs = 24 * 60 * 60 * 1000;
  const [lastLibraryUpdateAt, setLastLibraryUpdateAt] = useState(() => {
    return Number(window.localStorage.getItem("physifyLastLibraryUpdateAt") || 0);
  });
  const [currentTime, setCurrentTime] = useState(Date.now());

  const isRateLimitError = libraryError.toLowerCase().includes("rate limit") ||
    libraryError.toLowerCase().includes("cooling down");

  const genreSyncProgressPercent = getGenreSyncProgressPercent(genreSyncProgress, genreSyncElapsedMs);
  const isGenreSyncing = genreSyncProgress?.phase === "planning" || genreSyncProgress?.phase === "syncing";

  const libraryCooldownEndsAt = lastLibraryUpdateAt + libraryCooldownMs;
  const libraryCooldownRemainingMs = Math.max(libraryCooldownEndsAt - currentTime, 0);
  const isLibraryCooldownActive = libraryCooldownRemainingMs > 0;
  const libraryCooldownText = formatCooldownTime(libraryCooldownRemainingMs);
  const libraryCooldownProgress = isLibraryCooldownActive
    ? Math.min(((currentTime - lastLibraryUpdateAt) / libraryCooldownMs) * 100, 100)
    : 0;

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

      const completion = getAlbumCompletionPercentage(album, albumProgress);
      const matchesListenStatus =
        selectedListenStatus === "all" ||
        (selectedListenStatus === "listened" && completion === 100) ||
        (selectedListenStatus === "partly-listened" && completion > 0 && completion < 100) ||
        (selectedListenStatus === "new-to-me" && completion === 0);

      return matchesGenre && matchesArtistLetter && matchesListenStatus;
    });
  }, [albumProgress, filteredAlbums, selectedGenre, selectedGenres, selectedArtistLetter, selectedListenStatus, viewMode]);

  const visibleLibraryAlbums = useMemo(() => {
    return getAlbumsForDisplay(libraryFilterAlbums, albumProgress);
  }, [albumProgress, libraryFilterAlbums]);

  const areLibraryFiltersActive = selectedGenre !== "all" ||
    selectedGenres.length > 0 ||
    selectedArtistLetter !== "all" ||
    selectedListenStatus !== "all";

  useEffect(() => {
    if (viewMode !== "cover-flow") return;

    if (visibleLibraryAlbums.length === 0) {
      setSelectedCoverFlowAlbumId(null);
      return;
    }

    const selectedAlbumStillVisible = visibleLibraryAlbums.some((album) => {
      return getAlbumId(album) === selectedCoverFlowAlbumId;
    });

    if (!selectedAlbumStillVisible) {
      setSelectedCoverFlowAlbumId(getAlbumId(visibleLibraryAlbums[0]));
    }
  }, [selectedCoverFlowAlbumId, viewMode, visibleLibraryAlbums]);

  useEffect(() => {
    const countdownTimer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(countdownTimer);
    };
  }, []);

  useEffect(() => {
    if (genreSyncProgress?.phase !== "syncing" || !genreSyncProgress.startedAt) {
      setGenreSyncElapsedMs(0);
      return undefined;
    }

    const updateElapsedMs = () => {
      setGenreSyncElapsedMs(Math.max(0, Date.now() - genreSyncProgress.startedAt));
    };

    updateElapsedMs();
    const genreSyncTimer = window.setInterval(updateElapsedMs, 100);

    return () => {
      window.clearInterval(genreSyncTimer);
    };
  }, [genreSyncProgress?.phase, genreSyncProgress?.startedAt]);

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

    if (loadLibraryFunction === loadFullLibrary) {
      await syncLibraryGenres();
    }
  }

  async function handleGenreSync() {
    if (libraryLoading || isRateLimitError || filteredAlbums.length === 0 || isGenreSyncing) return;

    const confirmed = window.confirm(
      "Syncing may take a while depending on Library size.\n\nPlease keep the application OPEN while syncing.\n\n- This does NOT require spotify to be connected to work.\n\n- Failed syncing will NOT affect your library.\n\nProceed?"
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
          className={`primary-button load-library-button${isLibraryCooldownActive ? " cooling-down" : ""}`}
          type="button"
          onClick={() => handleLibraryUpdate(loadFullLibrary)}
          disabled={libraryLoading || isRateLimitError || isLibraryCooldownActive}
          style={{ "--library-cooldown-progress": `${libraryCooldownProgress}%` }}
        >
          <span>Load Full Library</span>
        </button>

        <button
          className={`secondary-button sync-genres-button${isGenreSyncing ? " syncing" : ""}`}
          type="button"
          onClick={handleGenreSync}
          disabled={libraryLoading || isRateLimitError || filteredAlbums.length === 0 || isGenreSyncing}
          style={{ "--sync-progress": `${genreSyncProgressPercent}%` }}
        >
          {isGenreSyncing && (
            <span
              className="sync-genres-button-fill"
              aria-hidden="true"
              style={{ width: `${genreSyncProgressPercent}%` }}
            />
          )}
          <span className="sync-genres-button-label">
            {isGenreSyncing ? "Syncing..." : "Sync Genres"}
          </span>
        </button>


        {isLibraryCooldownActive && (
          <p className="library-cooldown-message">
            Library update cooldown active. You can update again in {libraryCooldownText}.
          </p>
        )}

        {libraryLoading && !isGenreSyncing && <p className="library-loading-message">Loading Spotify data...</p>}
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
        <div className="library-view-tabs" role="tablist" aria-label="Library view options">
          <button
            className={`library-view-tab${viewMode === "grid" ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={viewMode === "grid"}
            onClick={() => updateViewMode("grid")}
          >
            Grid
          </button>
          <button
            className={`library-view-tab${viewMode === "genre-flow" ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={viewMode === "genre-flow"}
            onClick={() => updateViewMode("genre-flow")}
          >
            GenreFlow
          </button>
          <button
            className={`library-view-tab${viewMode === "cover-flow" ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={viewMode === "cover-flow"}
            onClick={() => updateViewMode("cover-flow")}
          >
            CoverFlow
          </button>
        </div>

        <h2>Albums - {visibleLibraryAlbums.length}</h2>
        {viewMode === "cover-flow" ? (
          <CoverFlow
            albums={libraryFilterAlbums}
            selectedAlbumId={selectedCoverFlowAlbumId}
            onAlbumSelect={(album) => setSelectedCoverFlowAlbumId(getAlbumId(album))}
          />
        ) : viewMode === "genre-flow" ? (
          <GenreFlow
            albums={filteredAlbums}
            displayAlbums={libraryFilterAlbums}
            areFiltersActive={areLibraryFiltersActive}
            onResetFilters={resetLibraryFilters}
          />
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