import React from "react";
import "../styles/home.css";
import "../styles/elements.css";

function Home() {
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
            <button className="primary-button" type="button">
              Connect to Spotify
            </button>
            <button className="secondary-button" type="button">
              Open Spotify
            </button>
          </div>
        </div>
      </section>

      <section className="home-status" aria-labelledby="status-heading">
        <h2 id="status-heading">App Skeleton</h2>

        <div className="feature-grid">
          <article className="feature-card">
            <h3>Playback</h3>
            <p>Placeholder area for currently playing track and controls.</p>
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
