import React, { useEffect, useState } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import "../styles/home.css";
import "../styles/elements.css";

function Home() {
  const { isSpotifyConnected, connectSpotify, disconnectSpotify, activeDevice, isPlaying } = usePlayer();

  const [spotifyProfile, setSpotifyProfile] = useState(null);
  const [spotifyDevices, setSpotifyDevices] = useState([]);
  const [connectionLoading, setConnectionLoading] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  const spotifyConnected = Boolean(spotifyProfile) || isSpotifyConnected;
  const connectedDevice = spotifyDevices.find((device) => device.is_active) || spotifyDevices[0] || activeDevice;

  function handleConnectSpotify() {
    window.open(
      "http://127.0.0.1:5050/api/spotify/login",
      "spotify-login",
      "width=500,height=700"
    );
  }

  async function refreshSpotifyConnection() {
    setConnectionLoading(true);
    setConnectionError("");

    try {
      const statusResponse = await fetch("http://127.0.0.1:5050/api/spotify/status", {
        cache: "no-store"
      });

      if (statusResponse.ok) {
        const statusData = await statusResponse.json();

        if (!statusData.connected) {
          setSpotifyProfile(null);
          setSpotifyDevices([]);
          disconnectSpotify();
          return;
        }
      }

      const profileResponse = await fetch("http://127.0.0.1:5050/api/spotify/me", {
        cache: "no-store"
      });

      if (!profileResponse.ok) {
        setSpotifyProfile(null);
        setSpotifyDevices([]);
        disconnectSpotify();
        return;
      }

      const profileData = await profileResponse.json();
      setSpotifyProfile(profileData);
      connectSpotify();

      const devicesResponse = await fetch("http://127.0.0.1:5050/api/spotify/devices", {
        cache: "no-store"
      });

      if (devicesResponse.ok) {
        const devicesData = await devicesResponse.json();
        setSpotifyDevices(devicesData.devices || []);
      }
    } catch (err) {
      setConnectionError(err.message);
      setSpotifyProfile(null);
      setSpotifyDevices([]);
      disconnectSpotify();
    } finally {
      setConnectionLoading(false);
    }
  }

  useEffect(() => {
    function handleSpotifyMessage(event) {
      if (event.data?.type === "SPOTIFY_CONNECTED") {
        refreshSpotifyConnection();
      }
    }

    window.addEventListener("message", handleSpotifyMessage);

    return () => {
      window.removeEventListener("message", handleSpotifyMessage);
    };
  }, []);

  useEffect(() => {
    refreshSpotifyConnection();

    function handleWindowFocus() {
      refreshSpotifyConnection();
    }

    function handleVisibilityChange() {
      if (!document.hidden) {
        refreshSpotifyConnection();
      }
    }

    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  async function handleDisconnectSpotify() {
    try {
      await fetch("http://127.0.0.1:5050/api/spotify/disconnect", {
        method: "POST"
      });
    } catch (err) {
      setConnectionError(err.message);
    }

    setSpotifyProfile(null);
    setSpotifyDevices([]);
    disconnectSpotify();
  }

  function handleOpenSpotify() {
    const spotifyWebPlayerUrl = "https://open.spotify.com/";

    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(spotifyWebPlayerUrl);
      return;
    }

    window.location.href = spotifyWebPlayerUrl;
  }

  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-content">
          <p className="eyebrow-text">Spotify companion dashboard</p>
          <h1>Physify</h1>
          <p className="home-tagline">
            Explore Spotify, control playback, track listening progress, earn EXP,
            unlock milestones and visualise your music habits.
          </p>

          <div className="home-actions">
            <button
              className="primary-button"
              type="button"
              onClick={spotifyConnected ? handleDisconnectSpotify : handleConnectSpotify}
              disabled={connectionLoading}
            >
              {spotifyConnected ? "Disconnect Spotify" : "Connect to Spotify"}
            </button>

            <button className="secondary-button" type="button" onClick={handleOpenSpotify}>
              Open Spotify
            </button>
          </div>

          <div className="home-connection-summary">
            <p>
              Status: <strong>{spotifyConnected ? "Connected" : "Not connected"}</strong>
            </p>
            {spotifyProfile && (
              <p>
                Account: <strong>{spotifyProfile.display_name || spotifyProfile.email || "Spotify user"}</strong>
              </p>
            )}
            <p>
              Device: <strong>{connectedDevice?.name || "No active Spotify device"}</strong>
            </p>
            {connectedDevice?.type && (
              <p>
                Device type: <strong>{connectedDevice.type}</strong>
              </p>
            )}
            <p>
              Playback: <strong>{isPlaying ? "Playing" : "Paused"}</strong>
            </p>
            {connectionLoading && <p>Checking Spotify connection...</p>}
            {connectionError && <p className="home-connection-error">{connectionError}</p>}
          </div>
        </div>
      </section>

      <section className="home-status" aria-labelledby="status-heading">
        <h2 id="status-heading">App Skeleton</h2>

        <div className="feature-grid">
          <article className="feature-card">
            <h3>Playback</h3>
            <p>
              {spotifyConnected
                ? `Physify is connected${connectedDevice?.name ? ` to ${connectedDevice.name}` : ""} and ready to control playback.`
                : "Connect to Spotify to view current playback and controls."}
            </p>
          </article>

          <article className="feature-card">
            <h3>Library</h3>
            <p>Placeholder area for albums, playlists, grid view, genre flow and cover flow.</p>
          </article>

          <article className="feature-card">
            <h3>Stats</h3>
            <p>Placeholder area for minutes listened, song plays, album plays and playlist data.</p>
          </article>

          <article className="feature-card">
            <h3>Progression</h3>
            <p>Placeholder area for EXP, levels, milestones and artist discography completion.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default Home;
