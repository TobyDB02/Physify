import PlayerControls from "../components/Player/PlayerControls";
import "../styles/simplified.css";

function SimplifiedView() {
  return (
    <main className="page simplified-page">
      <section className="page-header">
        <p className="eyebrow-text">Minimal playback mode</p>
        <h1>Simplified View</h1>
        <p>
          A focused Spotify companion view for quick playback controls and current album information.
        </p>
      </section>

      <section className="simplified-player-panel" aria-label="Simplified player">
        <div className="simplified-cover-placeholder">
          <span>Album Cover</span>
        </div>

        <div className="simplified-track-info">
          <h2>No track playing</h2>
          <p>Artist name will appear here</p>
          <p className="simplified-album-name">Album name will appear here</p>
        </div>

        <PlayerControls />
      </section>
    </main>
  );
}

export default SimplifiedView;