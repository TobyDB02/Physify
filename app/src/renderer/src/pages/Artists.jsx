import "../styles/library.css";
import "../styles/artists.css";

function Artists() {
  return (
    <main className="page artists-page">
      <section className="page-header">
        <p className="eyebrow-text">Artist overview</p>
        <h1>Artists</h1>
        <p>
          View Spotify artists, discography progress, listened albums and unlistened releases.
        </p>
      </section>

      <section className="artist-search-section" aria-label="Artist search">
        <input
          className="library-search"
          type="search"
          placeholder="Search for an artist"
          aria-label="Search artists"
        />

        <button className="primary-button" type="button">
          Search Artist
        </button>
      </section>

      <section className="feature-grid" aria-label="Artist feature overview">
        <article className="feature-card">
          <h3>Discography Completion</h3>
          <p>See what percentage of an artist's music you have listened to.</p>
        </article>

        <article className="feature-card">
          <h3>Unlistened Albums</h3>
          <p>Filter out albums and songs you have already heard.</p>
        </article>

        <article className="feature-card">
          <h3>Greyscale Covers</h3>
          <p>Unlistened albums can appear greyed out until you listen to them.</p>
        </article>

        <article className="feature-card">
          <h3>Artist Milestones</h3>
          <p>Unlock milestones for first listens, full albums and artist completion.</p>
        </article>
      </section>

      <section className="artist-discography-section">
        <h2>Example Artist Discography</h2>

        <div className="album-placeholder-grid">
          <article className="album-placeholder-card">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Listened Album</h3>
            <p>Completion: 100%</p>
          </article>

          <article className="album-placeholder-card unlistened">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Unlistened Album</h3>
            <p>Completion: 0%</p>
          </article>

          <article className="album-placeholder-card unlistened">
            <div className="album-cover-placeholder">Cover</div>
            <h3>Unlistened Single</h3>
            <p>Completion: 0%</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default Artists;