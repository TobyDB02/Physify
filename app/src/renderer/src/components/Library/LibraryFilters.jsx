import "../../styles/library.css";

function LibraryFilters({
  albums = [],
  viewMode = "grid",
  selectedGenre = "all",
  selectedGenres = [],
  isGenreListOpen = false,
  selectedArtistLetter = "all",
  selectedListenStatus = "all",
  onGenreChange,
  onGenreToggle,
  onGenreListToggle,
  onArtistLetterChange,
  onListenStatusChange,
  onResetFilters
}) {
  const genres = Array.from(
    new Set(albums.map((album) => album.genre).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const artistLetters = Array.from(
    new Set(
      albums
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

          <button
            className="genre-toggle-menu-button"
            type="button"
            onClick={onGenreListToggle}
            aria-expanded={isGenreListOpen}
          >
            Genres ({selectedGenres.length === 0 ? genres.length : selectedGenres.length})
          </button>

          {isGenreListOpen && (
            <div className="genre-toggle-list">
              {genres.map((genre) => {
                const isChecked = selectedGenres.length === 0 || selectedGenres.includes(genre);

                return (
                  <label className="genre-toggle-option" key={genre}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onGenreToggle?.(genre)}
                    />
                    <span>{genre}</span>
                  </label>
                );
              })}
            </div>
          )}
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
                {genre}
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
