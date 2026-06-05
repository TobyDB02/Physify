import { useMemo } from "react";
import { useLibrary } from "../../context/LibraryContext.jsx";
import { useProgression } from "../../context/ProgressionContext";
import { getAlbumsForDisplay } from "../../utils/albumUtils.js";
import "../../styles/library.css";

function normaliseGenreKey(value = "") {
  return String(value).toLowerCase().replace(/[^a-z]/g, "");
}

function findGenreLabel(genreTree = {}, targetGenreKey = "") {
  const normalisedTargetGenreKey = normaliseGenreKey(targetGenreKey);

  for (const [genreKey, genreNode] of Object.entries(genreTree || {})) {
    if (normaliseGenreKey(genreKey) === normalisedTargetGenreKey) {
      return genreNode?.name || genreKey;
    }

    const childLabel = findGenreLabel(genreNode?.children || {}, normalisedTargetGenreKey);

    if (childLabel) {
      return childLabel;
    }
  }

  return null;
}

function formatGenreFallback(genreKey = "") {
  if (!genreKey || genreKey === "Unknown") return "Unknown";

  return String(genreKey)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function LibraryFilters({
  albums = [],
  viewMode = "grid",
  selectedGenre = "all",
  selectedArtistLetter = "all",
  selectedListenStatus = "all",
  onGenreChange,
  onArtistLetterChange,
  onListenStatusChange,
  onResetFilters
}) {
  const { genreTree = {} } = useLibrary();
  const { albumProgress = {} } = useProgression();
  const visibleAlbums = useMemo(() => {
    return getAlbumsForDisplay(albums, albumProgress);
  }, [albums, albumProgress]);

  const genres = Array.from(
    new Set(
      visibleAlbums.flatMap((album) => {
        const albumGenres = Array.isArray(album.genres) && album.genres.length > 0
          ? album.genres
          : [album.genre];

        return albumGenres.map(normaliseGenreKey).filter(Boolean);
      })
    )
  ).sort((a, b) => a.localeCompare(b));

  const artistLetters = Array.from(
    new Set(
      visibleAlbums
        .map((album) => album.artistName?.trim()?.charAt(0)?.toUpperCase())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  const showGenreToggleList = viewMode === "genre-flow";

  return (
    <section className="library-filters" aria-label="Library filters">
      {showGenreToggleList ? (
        <div className="library-filter-group genre-toggle-filter">
          <p className="library-filter-label">Genres</p>
          <p className="library-filter-note">Use the genre flow below to browse parent genres and subgenres.</p>
        </div>
      ) : (
        <div className="library-filter-group">
          <label htmlFor="library-genre-filter">Genre</label>
          <select
            id="library-genre-filter"
            className="library-select"
            value={selectedGenre}
            onChange={(event) => onGenreChange?.(event.target.value)}
          >
            <option value="all">All genres</option>
            {genres.map((genre) => (
              <option value={genre} key={genre}>
                {findGenreLabel(genreTree, genre) || formatGenreFallback(genre)}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="library-filter-group">
        <label htmlFor="library-artist-letter-filter">Artist first letter</label>
        <select
          id="library-artist-letter-filter"
          className="library-select"
          value={selectedArtistLetter}
          onChange={(event) => onArtistLetterChange?.(event.target.value)}
        >
          <option value="all">All artists</option>
          {artistLetters.map((letter) => (
            <option value={letter} key={letter}>
              {letter}
            </option>
          ))}
        </select>
      </div>

      <div className="library-filter-group">
        <label htmlFor="library-listen-status-filter">Listening status</label>
        <select
          id="library-listen-status-filter"
          className="library-select"
          value={selectedListenStatus}
          onChange={(event) => onListenStatusChange?.(event.target.value)}
        >
          <option value="all">All albums</option>
          <option value="listened">Listened</option>
          <option value="partly-listened">Partly listened</option>
          <option value="new-to-me">New to me</option>
        </select>
      </div>

      <button className="secondary-button" type="button" onClick={onResetFilters}>
        Reset filters
      </button>
    </section>
  );
}

export default LibraryFilters;
