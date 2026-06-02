import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/library.css";

function getSongId(song) {
  return song.id || song.uri || song.title;
}

function getSongPlayCount(song, songProgress) {
  const songId = getSongId(song);

  if (!songId) return song.playCount || 0;

  return songProgress[songId]?.playCount || song.playCount || 0;
}

function AlbumHeatmap({ album }) {
  const { songProgress } = useProgression();

  if (!album) {
    return (
      <section className="album-heatmap-empty">
        <p>Select an album to view its listening heatmap.</p>
      </section>
    );
  }

  const songs = (album.songs || []).map((song) => ({
    ...song,
    playCount: getSongPlayCount(song, songProgress)
  }));
  const highestPlayCount = Math.max(...songs.map((song) => song.playCount || 0), 1);

  function getHeatLevel(playCount = 0) {
    if (playCount === 0) return 0;

    const percentage = playCount / highestPlayCount;

    if (percentage <= 0.25) return 1;
    if (percentage <= 0.5) return 2;
    if (percentage <= 0.75) return 3;
    return 4;
  }

  return (
    <section className="album-heatmap" aria-label={`${album.title} listening heatmap`}>
      <div className="album-heatmap-header">
        <div>
          <p className="eyebrow-text">Album heatmap</p>
          <h2>{album.title}</h2>
          <p>{album.artistName}</p>
        </div>

        <div className="album-heatmap-summary">
          <strong>{album.completionPercentage}%</strong>
          <span>listened</span>
        </div>
      </div>

      {songs.length === 0 ? (
        <p className="album-heatmap-message">No songs are available for this album yet.</p>
      ) : (
        <div className="album-heatmap-grid">
          {songs.map((song, index) => {
            const heatLevel = getHeatLevel(song.playCount);

            return (
              <article className={`album-heatmap-cell heat-${heatLevel}`} key={getSongId(song)}>
                <span className="album-heatmap-track-number">{index + 1}</span>
                <div>
                  <h3>{song.title}</h3>
                  <p>{song.playCount || 0} plays</p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="album-heatmap-legend" aria-label="Heatmap legend">
        <span>Less played</span>
        <div className="legend-cell heat-0" />
        <div className="legend-cell heat-1" />
        <div className="legend-cell heat-2" />
        <div className="legend-cell heat-3" />
        <div className="legend-cell heat-4" />
        <span>Most played</span>
      </div>
    </section>
  );
}

export default AlbumHeatmap;
