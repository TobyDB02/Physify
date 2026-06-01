import { useMemo } from "react";
import AlbumHeatmap from "../components/Stats/AlbumHeatmap";
import { useLibrary } from "../context/LibraryContext.jsx";
import "../styles/album.css";

function Album() {
  const { albums } = useLibrary();
  const selectedAlbum = albums[0] || null;

  const albumStats = useMemo(() => {
    if (!selectedAlbum) {
      return {
        totalPlays: 0,
        songsHeard: 0,
        totalSongs: 0,
        totalMinutes: 0,
        expEarned: 0
      };
    }

    const songs = selectedAlbum.songs || [];
    const totalPlays = songs.reduce((total, song) => total + (song.playCount || 0), 0);
    const songsHeard = songs.filter((song) => (song.playCount || 0) > 0).length;
    const totalSeconds = songs.reduce(
      (total, song) => total + ((song.durationSeconds || song.duration || 0) * (song.playCount || 0)),
      0
    );
    const totalMinutes = Math.floor(totalSeconds / 60);
    const expEarned = totalMinutes;

    return {
      totalPlays,
      songsHeard,
      totalSongs: songs.length,
      totalMinutes,
      expEarned
    };
  }, [selectedAlbum]);

  return (
    <main className="page album-page">
      <section className="page-header">
        <p className="eyebrow-text">Album details</p>
        <h1>{selectedAlbum ? selectedAlbum.title : "Album"}</h1>
        <p>
          View album information, track listing, playback options and listening heatmap data.
        </p>
      </section>

      <section className="album-overview" aria-label="Album overview">
        <div className="album-cover-placeholder large">
          {selectedAlbum?.coverImage ? (
            <img src={selectedAlbum.coverImage} alt={`${selectedAlbum.title} cover`} />
          ) : (
            "Album Cover"
          )}
        </div>

        <div className="album-details-panel">
          <p className="eyebrow-text">Selected album</p>
          <h2>{selectedAlbum ? selectedAlbum.title : "No album selected"}</h2>
          <p>{selectedAlbum ? selectedAlbum.artistName : "Artist name will appear here."}</p>
          {selectedAlbum && <p>{selectedAlbum.genre} · {selectedAlbum.completionPercentage}% listened</p>}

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
          <p>{albumStats.totalPlays} plays</p>
        </article>

        <article className="feature-card">
          <h3>Songs Heard</h3>
          <p>{albumStats.songsHeard} / {albumStats.totalSongs}</p>
        </article>

        <article className="feature-card">
          <h3>Total Minutes</h3>
          <p>{albumStats.totalMinutes} minutes</p>
        </article>

        <article className="feature-card">
          <h3>EXP Earned</h3>
          <p>{albumStats.expEarned} EXP</p>
        </article>
      </section>

      <section className="track-list-section">
        <h2>Track List</h2>

        <div className="track-list">
          {selectedAlbum?.songs?.length ? (
            selectedAlbum.songs.map((song, index) => (
              <div className="track-row" key={song.id || song.title}>
                <span>{index + 1}</span>
                <strong>{song.title}</strong>
                <span>{song.playCount || 0} plays</span>
              </div>
            ))
          ) : (
            <div className="track-row">
              <span>-</span>
              <strong>No tracks available</strong>
              <span>0 plays</span>
            </div>
          )}
        </div>
      </section>

      <AlbumHeatmap album={selectedAlbum} />
    </main>
  );
}

export default Album;