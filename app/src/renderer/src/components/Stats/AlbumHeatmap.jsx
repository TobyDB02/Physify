import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/stats.css";

function getSongId(song) {
  return song.id || song.uri || song.title;
}

function getSongPlayCount(song, songProgress) {
  const songId = getSongId(song);

  if (!songId) return song.playCount || 0;

  return songProgress[songId]?.playCount || song.playCount || 0;
}

function clampHeatLevel(level = 0) {
  return Math.max(0, Math.min(Math.round(level), 5));
}

export function getAlbumHeatmapLevel(playCount = 0, highestPlayCount = 0) {
  if (highestPlayCount <= 0 || playCount <= 0) {
    return 0;
  }

  const playedFraction = playCount / highestPlayCount;

  if (playedFraction <= 1 / 6) return 0;
  if (playedFraction <= 2 / 6) return 1;
  if (playedFraction <= 3 / 6) return 2;
  if (playedFraction <= 4 / 6) return 3;
  if (playedFraction <= 5 / 6) return 4;

  return 5;
}

function getMiddleHeatLevel(smallerLevel, biggerLevel) {
  return clampHeatLevel((smallerLevel + biggerLevel) / 2);
}

function clampFraction(value = 0) {
  return Math.max(0, Math.min(Number(value) || 0, 1));
}

function getHeatmapShapeWidth(playedFraction = 0) {
  const clampedFraction = clampFraction(playedFraction);
  const minimumWidth = 24;
  const maximumWidth = 100;

  return minimumWidth + (maximumWidth - minimumWidth) * clampedFraction;
}

function getRelationshipFraction(leftPlayCount = 0, rightPlayCount = 0) {
  const biggerPlayCount = Math.max(leftPlayCount, rightPlayCount);
  const smallerPlayCount = Math.min(leftPlayCount, rightPlayCount);

  if (biggerPlayCount <= 0) {
    return 0;
  }

  return (biggerPlayCount - smallerPlayCount) / biggerPlayCount;
}

function getTransitionWidth(leftWidth, rightWidth, relationshipFraction = 0) {
  const smoothedRelationship = clampFraction(relationshipFraction);
  const midpointWidth = (leftWidth + rightWidth) / 2;
  const softerWidth = leftWidth + (rightWidth - leftWidth) * 0.42;

  return midpointWidth * (1 - smoothedRelationship) + softerWidth * smoothedRelationship;
}

function getSmoothedShapeWidths(rowWidths = []) {
  return rowWidths.map((width, index) => {
    const previousWidth = rowWidths[index - 1];
    const nextWidth = rowWidths[index + 1];

    if (previousWidth === undefined && nextWidth === undefined) {
      return width;
    }

    if (previousWidth === undefined) {
      return width * 0.7 + nextWidth * 0.3;
    }

    if (nextWidth === undefined) {
      return width * 0.7 + previousWidth * 0.3;
    }

    return width * 0.55 + previousWidth * 0.225 + nextWidth * 0.225;
  });
}

export function getSmoothedHeatLevels(playCounts = []) {
  const highestPlayCount = Math.max(...playCounts, 0);
  const heatLevels = playCounts.map((playCount) => getAlbumHeatmapLevel(playCount, highestPlayCount));

  if (playCounts.length <= 1 || highestPlayCount <= 0) {
    return heatLevels;
  }

  const smoothedHeatLevels = [...heatLevels];

  for (let index = 0; index < playCounts.length - 1; index += 1) {
    const leftPlayCount = playCounts[index];
    const rightPlayCount = playCounts[index + 1];
    const biggerPlayCount = Math.max(leftPlayCount, rightPlayCount);
    const smallerPlayCount = Math.min(leftPlayCount, rightPlayCount);

    if (biggerPlayCount <= 0 || biggerPlayCount === smallerPlayCount) {
      continue;
    }

    const leftLevel = heatLevels[index];
    const rightLevel = heatLevels[index + 1];
    const biggerLevel = Math.max(leftLevel, rightLevel);
    const smallerLevel = Math.min(leftLevel, rightLevel);
    const levelDifference = Math.abs(leftLevel - rightLevel);
    const relationshipFraction = (biggerPlayCount - smallerPlayCount) / biggerPlayCount;
    const relationshipCheck = levelDifference * relationshipFraction;
    const smallerTrackIndex = leftPlayCount <= rightPlayCount ? index : index + 1;

    if (relationshipCheck === 0) {
      continue;
    }

    if (relationshipCheck <= 0.5) {
      smoothedHeatLevels[smallerTrackIndex] = Math.max(smoothedHeatLevels[smallerTrackIndex], biggerLevel);
    } else if (relationshipCheck <= 1) {
      smoothedHeatLevels[smallerTrackIndex] = Math.max(
        smoothedHeatLevels[smallerTrackIndex],
        getMiddleHeatLevel(smallerLevel, biggerLevel)
      );
    } else if (relationshipCheck > 3) {
      smoothedHeatLevels[smallerTrackIndex] = 0;
    } else if (relationshipCheck > 2) {
      smoothedHeatLevels[smallerTrackIndex] = Math.floor(smoothedHeatLevels[smallerTrackIndex] / 2);
    }
  }

  return smoothedHeatLevels.map(clampHeatLevel);
}

export function getHeatmapShapeRows(playCounts = []) {
  const highestPlayCount = Math.max(...playCounts, 0);
  const heatLevels = getSmoothedHeatLevels(playCounts);
  const playedFractions = playCounts.map((playCount) => {
    if (highestPlayCount <= 0 || playCount <= 0) {
      return 0;
    }

    return clampFraction(playCount / highestPlayCount);
  });
  const rowWidths = getSmoothedShapeWidths(playedFractions.map(getHeatmapShapeWidth));

  return playCounts.map((playCount, index) => {
    const previousWidth = rowWidths[index - 1];
    const currentWidth = rowWidths[index] || 0;
    const nextWidth = rowWidths[index + 1];
    const previousRelationship = index > 0 ? getRelationshipFraction(playCounts[index - 1], playCount) : 0;
    const nextRelationship = index < playCounts.length - 1 ? getRelationshipFraction(playCount, playCounts[index + 1]) : 0;
    const topWidth = previousWidth === undefined
      ? currentWidth
      : getTransitionWidth(previousWidth, currentWidth, previousRelationship);
    const bottomWidth = nextWidth === undefined
      ? currentWidth
      : getTransitionWidth(currentWidth, nextWidth, nextRelationship);

    return {
      playCount,
      heatLevel: heatLevels[index] || 0,
      playedFraction: playedFractions[index] || 0,
      relationshipToPrevious: previousRelationship,
      relationshipToNext: nextRelationship,
      width: currentWidth,
      topWidth,
      bottomWidth
    };
  });
}

export function getSongsWithHeatmapData(songs = []) {
  const playCounts = songs.map((song) => Number(song.playCount || 0));
  const heatmapRows = getHeatmapShapeRows(playCounts);

  return songs.map((song, index) => ({
    ...song,
    heatLevel: heatmapRows[index]?.heatLevel || 0,
    heatmapShape: heatmapRows[index] || {
      playCount: 0,
      heatLevel: 0,
      playedFraction: 0,
      relationshipToPrevious: 0,
      relationshipToNext: 0,
      width: 0,
      topWidth: 0,
      bottomWidth: 0
    }
  }));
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

  const songs = getSongsWithHeatmapData(
    (album.songs || []).map((song) => ({
      ...song,
      playCount: getSongPlayCount(song, songProgress)
    }))
  );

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
            return (
              <article className={`album-heatmap-cell heat-${song.heatLevel}`} key={getSongId(song)}>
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
        <div className="legend-cell heat-5" />
        <span>Most played</span>
      </div>
    </section>
  );
}

export default AlbumHeatmap;
