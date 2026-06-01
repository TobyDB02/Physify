import "../styles/library.css";

function Library() {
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
        />

        <select className="library-select" aria-label="Sort library">
          <option>Sort by album name</option>
          <option>Sort by artist name</option>
          <option>Sort by recently played</option>
        </select>

        <select className="library-select" aria-label="Choose library view">
          <option>Grid view</option>
          <option>Genre flow</option>
          <option>Cover flow</option>
        </select>
      </section>

      <section className="feature-grid" aria-label="Library view modes">
        <article className="feature-card">
          <h3>Grid View</h3>
          <p>Display albums in a customisable grid with album names, artist names or cover-only mode.</p>
        </article>

        <article className="feature-card">
          <h3>Genre Flow</h3>
          <p>Group albums by genre and highlight similar genres when an album is selected.</p>
        </article>

        <article className="feature-card">
          <h3>Cover Flow</h3>
          <p>Browse albums in a shelf-like display designed for flicking through covers.</p>
        </article>

        <article className="feature-card">
          <h3>Playlists</h3>
          <p>View Spotify playlists and track listening time for specific playlists.</p>
        </article>
      </section>

      <section className="library-placeholder-section">
        <h2>Albums</h2>

        <div className="album-placeholder-grid">
          <article className="album-placeholder-card">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Album Name</h3>
            <p>Artist Name</p>
          </article>

          <article className="album-placeholder-card">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Album Name</h3>
            <p>Artist Name</p>
          </article>

          <article className="album-placeholder-card">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Album Name</h3>
            <p>Artist Name</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default Library;