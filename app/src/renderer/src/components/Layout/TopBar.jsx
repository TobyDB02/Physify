import { useCallback, useEffect, useState } from "react";
import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/layout.css";

function TopBar() {
  const { isSpotifyConnected, connectSpotify } = usePlayer();
  const [spotifyProfile, setSpotifyProfile] = useState(null);
  const [spotifyDevices, setSpotifyDevices] = useState([]);

  const spotifyConnected = Boolean(spotifyProfile) || isSpotifyConnected;
  const connectedDevice = spotifyDevices.find((device) => device.is_active) || spotifyDevices[0] || null;

  const refreshSpotifyStatus = useCallback(async () => {
    try {
      const profileResponse = await fetch("http://127.0.0.1:5050/api/spotify/me");

      if (!profileResponse.ok) {
        setSpotifyProfile(null);
        setSpotifyDevices([]);
        return;
      }

      const profileData = await profileResponse.json();
      setSpotifyProfile(profileData);
      connectSpotify();

      const devicesResponse = await fetch("http://127.0.0.1:5050/api/spotify/devices");

      if (devicesResponse.ok) {
        const devicesData = await devicesResponse.json();
        setSpotifyDevices(devicesData.devices || []);
      }
    } catch (err) {
      setSpotifyProfile(null);
      setSpotifyDevices([]);
    }
  }, [connectSpotify]);

  function handleOpenSpotify() {
    const spotifyWebPlayerUrl = spotifyProfile?.id
      ? `https://open.spotify.com/user/${spotifyProfile.id}`
      : "https://open.spotify.com";

      if (window.electronAPI?.openExternal) {
          window.electronAPI.openExternal(spotifyWebPlayerUrl);
      } else {
          window.open(spotifyWebPlayerUrl, "_blank", "noopener,noreferrer");
      }
  }

  useEffect(() => {
    refreshSpotifyStatus();

    const intervalId = window.setInterval(refreshSpotifyStatus, 30000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [refreshSpotifyStatus]);

  useEffect(() => {
    function handleSpotifyMessage(event) {
      if (event.data?.type === "SPOTIFY_CONNECTED") {
        refreshSpotifyStatus();
      }
    }

    window.addEventListener("message", handleSpotifyMessage);

    return () => {
      window.removeEventListener("message", handleSpotifyMessage);
    };
  }, [refreshSpotifyStatus]);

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