import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/layout.css";

function TopBar() {
  const { isSpotifyConnected, activeDevice } = usePlayer();

  const spotifyConnected = isSpotifyConnected;
  const connectedDevice = activeDevice;

  function handleOpenSpotify() {
    const spotifyWebPlayerUrl = "https://open.spotify.com/";

    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(spotifyWebPlayerUrl);
      return;
    }

    window.open(spotifyWebPlayerUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <header className="topbar">
      <div className="topbar-page-info">
        <p className="topbar-label">Physify Desktop</p>
        <h2>Spotify Companion</h2>
      </div>

      <div className="topbar-actions">
        <div
          className={spotifyConnected ? "spotify-status connected" : "spotify-status"}
          aria-label="Spotify connection status"
        >
          <span className="status-dot" />
          <span>{spotifyConnected ? "Connected" : "Not connected"}</span>
          {connectedDevice?.name && <span>· {connectedDevice.name}</span>}
        </div>

        <button className="topbar-button" type="button" onClick={handleOpenSpotify}>
          Open Spotify
        </button>
      </div>
    </header>
  );
}

export default TopBar;