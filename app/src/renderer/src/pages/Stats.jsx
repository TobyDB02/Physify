import { useStats } from "../context/StatsContext.jsx";
import "../styles/stats.css";

function Stats() {
  const { stats, recordListen, resetStats } = useStats();

  function handleDemoListen() {
    recordListen({
      songId: "demo-song-001",
      songName: "Demo Song",
      albumId: "demo-album-001",
      albumName: "Demo Album",
      artistId: "demo-artist-001",
      artistName: "Demo Artist",
      playlistId: "demo-playlist-001",
      playlistName: "Demo Playlist",
      listenedSeconds: 214
    });
  }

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
          <p>{stats.totalMinutesListened} minutes</p>
        </article>

        <article className="feature-card">
          <h3>Top Artist</h3>
          <p>{stats.topArtist?.name || "No artist data yet."}</p>
        </article>

        <article className="feature-card">
          <h3>Top Song</h3>
          <p>{stats.topSong?.name || "No song data yet."}</p>
        </article>

        <article className="feature-card">
          <h3>Top Album</h3>
          <p>{stats.topAlbum?.name || "No album data yet."}</p>
        </article>
      </section>

      <section className="stats-section">
        <h2>Detailed Stats</h2>

        <div className="stats-list">
          <div className="stats-row">
            <span>Artists tracked</span>
            <strong>{stats.artistsTracked}</strong>
          </div>

          <div className="stats-row">
            <span>Songs tracked</span>
            <strong>{stats.songsTracked}</strong>
          </div>

          <div className="stats-row">
            <span>Albums tracked</span>
            <strong>{stats.albumsTracked}</strong>
          </div>

          <div className="stats-row">
            <span>Playlists tracked</span>
            <strong>{stats.playlistsTracked}</strong>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <h2>Demo Actions</h2>
        <div className="home-actions">
          <button className="primary-button" type="button" onClick={handleDemoListen}>
            Add Demo Listen
          </button>

          <button className="secondary-button" type="button" onClick={resetStats}>
            Reset Stats
          </button>
        </div>
      </section>
    </main>
  );
}

export default Stats;