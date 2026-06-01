import "../../styles/layout.css";

function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar-page-info">
        <p className="topbar-label">Physify Desktop</p>
        <h2>Spotify Companion</h2>
      </div>

      <div className="topbar-actions">
        <div className="spotify-status" aria-label="Spotify connection status">
          <span className="status-dot" />
          <span>Not connected</span>
        </div>

        <button className="topbar-button" type="button">
          Open Spotify
        </button>
      </div>
    </header>
  );
}

export default TopBar;