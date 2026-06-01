import { useLibrary } from "../context/LibraryContext.jsx";
import "../styles/library.css";

function Library() {
  const {
    filteredAlbums,
    searchQuery,
    sortOption,
    viewMode,
    albumsPerRow,
    showAlbumNames,
    showArtistNames,
    updateSearchQuery,
    updateSortOption,
    updateViewMode,
    setAlbumsPerRow,
    setShowAlbumNames,
    setShowArtistNames
  } = useLibrary();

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
      </section>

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
          <p>{filteredAlbums.length} albums match your filters.</p>
        </article>

        <article className="feature-card">
          <h3>Sorting</h3>
          <p>{sortOption.replace("-", " ")}</p>
        </article>

        <article className="feature-card">
          <h3>Layout</h3>
          <p>{albumsPerRow} albums per row.</p>
        </article>
      </section>

      <section className="library-placeholder-section">
        <h2>Albums</h2>

        {filteredAlbums.length === 0 ? (
          <p>No albums match your search.</p>
        ) : (
          <div
            className="album-placeholder-grid"
            style={{ gridTemplateColumns: `repeat(${albumsPerRow}, minmax(0, 1fr))` }}
          >
            {filteredAlbums.map((album) => (
              <article
                className={album.listened ? "album-placeholder-card" : "album-placeholder-card unlistened"}
                key={album.id}
              >
                <div className="album-cover-placeholder">
                  {album.coverImage ? (
                    <img src={album.coverImage} alt={`${album.title} cover`} />
                  ) : (
                    "Cover"
                  )}
                </div>

                {showAlbumNames && <h3>{album.title}</h3>}
                {showArtistNames && <p>{album.artistName}</p>}
                <p>{album.genre}</p>
                <p>Completion: {album.completionPercentage}%</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Library;