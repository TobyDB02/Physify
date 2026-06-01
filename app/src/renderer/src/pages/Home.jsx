import React, { useEffect } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import "../styles/home.css";
import "../styles/elements.css";

function Home() {
  const { isSpotifyConnected, connectSpotify, disconnectSpotify, activeDevice, isPlaying } = usePlayer();

  function handleConnectSpotify() {
    window.open(
      "http://127.0.0.1:5050/api/spotify/login",
      "_blank",
      "width=500,height=700,noopener,noreferrer"
    );
  }

  useEffect(() => {
    function handleSpotifyMessage(event) {
      if (event.data?.type === "SPOTIFY_CONNECTED") {
        connectSpotify();
      }
    }

    window.addEventListener("message", handleSpotifyMessage);

    return () => {
      window.removeEventListener("message", handleSpotifyMessage);
    };
  }, [connectSpotify]);

  function handleOpenSpotify() {
    window.open("https://open.spotify.com", "_blank", "noopener,noreferrer");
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
              onClick={isSpotifyConnected ? disconnectSpotify : handleConnectSpotify}
            >
              {isSpotifyConnected ? "Disconnect Spotify" : "Connect to Spotify"}
            </button>

            <button className="secondary-button" type="button" onClick={handleOpenSpotify}>
              Open Spotify
            </button>
          </div>

          <div className="home-connection-summary">
            <p>
              Status: <strong>{isSpotifyConnected ? "Connected" : "Not connected"}</strong>
            </p>
            <p>
              Device: <strong>{activeDevice?.name || "No active Spotify device"}</strong>
            </p>
            <p>
              Playback: <strong>{isPlaying ? "Playing" : "Paused"}</strong>
            </p>
          </div>
        </div>
      </section>

      <section className="home-status" aria-labelledby="status-heading">
        <h2 id="status-heading">App Skeleton</h2>

        <div className="feature-grid">
          <article className="feature-card">
            <h3>Playback</h3>
            <p>
              {isSpotifyConnected
                ? "Physify is connected to the demo Spotify device and ready to track playback."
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
