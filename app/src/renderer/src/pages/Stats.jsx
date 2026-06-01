import "../styles/stats.css";

function Stats() {
  return (
    <main className="page stats-page">
      <section className="page-header">
        <p className="eyebrow-text">Listening analytics</p>
        <h1>Stats</h1>
        <p>
          Track your Spotify listening habits through locally stored Physify data.
        </p>
      </section>

      <section className="feature-grid" aria-label="Listening statistics overview">
        <article className="feature-card">
          <h3>Minutes Listened</h3>
          <p>0 minutes</p>
        </article>

        <article className="feature-card">
          <h3>Top Artist</h3>
          <p>No artist data yet.</p>
        </article>

        <article className="feature-card">
          <h3>Top Song</h3>
          <p>No song data yet.</p>
        </article>

        <article className="feature-card">
          <h3>Top Album</h3>
          <p>No album data yet.</p>
        </article>
      </section>

      <section className="stats-section">
        <h2>Detailed Stats</h2>

        <div className="stats-list">
          <div className="stats-row">
            <span>Artists tracked</span>
            <strong>0</strong>
          </div>

          <div className="stats-row">
            <span>Songs tracked</span>
            <strong>0</strong>
          </div>

          <div className="stats-row">
            <span>Albums tracked</span>
            <strong>0</strong>
          </div>

          <div className="stats-row">
            <span>Playlists tracked</span>
            <strong>0</strong>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Stats;