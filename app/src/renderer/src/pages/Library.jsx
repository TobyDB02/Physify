import { useMemo, useState } from "react";
import { useLibrary } from "../context/LibraryContext.jsx";
import CoverFlow from "../components/Library/CoverFlow";
import AlbumGrid from "../components/Library/AlbumGrid";
import GenreFlow from "../components/Library/GenreFlow";
import LibraryFilters from "../components/Library/LibraryFilters";
import "../styles/library.css";

function Library() {
  const {
    filteredAlbums,
    searchQuery,
    sortOption,
    viewMode,
    albumsPerRow,
    libraryLoading,
    libraryError,
    loadFullLibrary,
    loadPreviewLibrary,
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

  const libraryFilterAlbums = useMemo(() => {
    return filteredAlbums.filter((album) => {
      const matchesGenre =
        viewMode === "genre-flow"
          ? selectedGenres.length === 0 || selectedGenres.includes(album.genre)
          : selectedGenre === "all" || album.genre === selectedGenre;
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
          className="secondary-button"
          type="button"
          onClick={loadPreviewLibrary}
          disabled={libraryLoading}
        >
          Load Preview
        </button>

        <button
          className="primary-button"
          type="button"
          onClick={loadFullLibrary}
          disabled={libraryLoading}
        >
          Load Full Library
        </button>

        {libraryLoading && <p className="library-loading-message">Loading Spotify library...</p>}
        {libraryError && <p className="library-error">{libraryError}</p>}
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

      <section className="feature-grid" aria-label="Library view modes">
        <article className="feature-card">
          <h3>Current View</h3>
          <p>{viewMode.replace("-", " ")}</p>
        </article>

        <article className="feature-card">
          <h3>Albums Found</h3>
          <p>{libraryFilterAlbums.length} albums match your filters.</p>
        </article>

        <article className="feature-card">
          <h3>Sorting</h3>
          <p>{sortOption.replace("-", " ")}</p>
        </article>

        {viewMode === "grid" && (
          <article className="feature-card">
            <h3>Layout</h3>
            <p>{albumsPerRow} albums per row.</p>
          </article>
        )}
      </section>

      <section className="library-placeholder-section">
        <h2>Albums</h2>

        {viewMode === "cover-flow" ? (
          <CoverFlow albums={libraryFilterAlbums} />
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