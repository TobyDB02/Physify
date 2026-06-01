import "../styles/library.css";
import "../styles/artistDiscography.css";

function ArtistDiscography() {
  return (
    <main className="page artist-discography-page">
      <section className="page-header">
        <p className="eyebrow-text">Discography completion</p>
        <h1>Artist Discography</h1>
        <p>
          View an artist's Spotify discography, track what you have listened to and filter out completed releases.
        </p>
      </section>

      <section className="artist-progress-summary" aria-label="Artist progress summary">
        <article className="feature-card">
          <h3>Artist</h3>
          <p>No artist selected</p>
        </article>

        <article className="feature-card">
          <h3>Discography Listened</h3>
          <p>0%</p>
        </article>

        <article className="feature-card">
          <h3>Albums Completed</h3>
          <p>0 / 0</p>
        </article>

        <article className="feature-card">
          <h3>Songs Heard</h3>
          <p>0 / 0</p>
        </article>
      </section>

      <section className="library-controls" aria-label="Discography filters">
        <input
          className="library-search"
          type="search"
          placeholder="Search this discography"
          aria-label="Search artist discography"
        />

        <select className="library-select" aria-label="Filter discography">
          <option>Show all releases</option>
          <option>Only listened</option>
          <option>Only unlistened</option>
        </select>

        <select className="library-select" aria-label="Release type filter">
          <option>Albums, EPs and singles</option>
          <option>Albums only</option>
          <option>EPs only</option>
          <option>Singles only</option>
        </select>
      </section>

      <section className="artist-discography-section">
        <h2>Releases</h2>

        <div className="album-placeholder-grid">
          <article className="album-placeholder-card">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Listened Release</h3>
            <p>Completion: 100%</p>
          </article>

          <article className="album-placeholder-card unlistened">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Unlistened Release</h3>
            <p>Completion: 0%</p>
          </article>

          <article className="album-placeholder-card unlistened">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Greyed Out Release</h3>
            <p>Completion: 0%</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default ArtistDiscography;
