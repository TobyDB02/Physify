import "../styles/album.css";

function Album() {
  return (
    <main className="page album-page">
      <section className="page-header">
        <p className="eyebrow-text">Album details</p>
        <h1>Album</h1>
        <p>
          View album information, track listing, playback options and listening heatmap data.
        </p>
      </section>

      <section className="album-overview" aria-label="Album overview">
        <div className="album-cover-placeholder large">Album Cover</div>

        <div className="album-details-panel">
          <p className="eyebrow-text">Selected album</p>
          <h2>No album selected</h2>
          <p>Artist name will appear here.</p>

          <div className="album-actions">
            <button className="primary-button" type="button">
              Play Album
            </button>

            <button className="secondary-button" type="button">
              Shuffle
            </button>

            <button className="secondary-button" type="button">
              View Heatmap
            </button>
          </div>
        </div>
      </section>

      <section className="album-stats-grid" aria-label="Album listening stats">
        <article className="feature-card">
          <h3>Album Plays</h3>
          <p>0 full plays</p>
        </article>

        <article className="feature-card">
          <h3>Songs Heard</h3>
          <p>0 / 0</p>
        </article>

        <article className="feature-card">
          <h3>Total Minutes</h3>
          <p>0 minutes</p>
        </article>

        <article className="feature-card">
          <h3>EXP Earned</h3>
          <p>0 EXP</p>
        </article>
      </section>

      <section className="track-list-section">
        <h2>Track List</h2>

        <div className="track-list">
          <div className="track-row">
            <span>1</span>
            <strong>Track name</strong>
            <span>0 plays</span>
          </div>

          <div className="track-row">
            <span>2</span>
            <strong>Track name</strong>
            <span>0 plays</span>
          </div>

          <div className="track-row">
            <span>3</span>
            <strong>Track name</strong>
            <span>0 plays</span>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Album;