import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePlayer } from "../../context/PlayerContext.jsx";
import { getThemeTextColor } from "../../utils/themeUtils.js";
import "../../styles/layout.css";

const DEFAULT_THEME_COLOR = "#1db954";
const THEME_COLOR_STORAGE_KEY = "physify-theme-color";

function TopBar() {
  const { isSpotifyConnected, activeDevice } = usePlayer();
  const location = useLocation();
  const [themeColor, setThemeColor] = useState(() => {
    return window.localStorage.getItem(THEME_COLOR_STORAGE_KEY) || DEFAULT_THEME_COLOR;
  });

  const spotifyConnected = isSpotifyConnected;
  const connectedDevice = activeDevice;

  const isHomePage = location.pathname === "/" || location.pathname === "/home";

  useEffect(() => {
    const themeTextColor = getThemeTextColor(themeColor);

    document.documentElement.style.setProperty("--theme-color", themeColor);
    document.documentElement.style.setProperty("--theme-text-color", themeTextColor);
    window.localStorage.setItem(THEME_COLOR_STORAGE_KEY, themeColor);
  }, [themeColor]);

  function handleThemeColorChange(event) {
    setThemeColor(event.target.value);
  }

  function handleThemeColorReset() {
    setThemeColor(DEFAULT_THEME_COLOR);
  }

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
        <div className="topbar-title-row">
          <h2>Spotify Companion</h2>
          {!isHomePage && (
            <div className="topbar-app-styling-actions">
              <label className="topbar-app-styling-control">
                <span>App Styling</span>
                <input
                  aria-label="Choose app theme colour"
                  className="topbar-app-styling-colour-input"
                  type="color"
                  value={themeColor}
                  onChange={handleThemeColorChange}
                />
              </label>

              {themeColor.toLowerCase() !== DEFAULT_THEME_COLOR && (
                <button
                  className="topbar-app-styling-reset"
                  type="button"
                  onClick={handleThemeColorReset}
                >
                  Reset to default
                </button>
              )}
            </div>
          )}
        </div>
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