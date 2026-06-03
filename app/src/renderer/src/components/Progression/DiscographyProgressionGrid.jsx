import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/progression.css";

function getReleaseId(release) {
  return release.id || release.albumId || release.name;
}

function getFirstBilledArtistName(artistName = "") {
  return String(artistName)
    .split(/,| & | feat\.? | ft\.? | featuring /i)[0]
    .trim() || "Unknown Artist";
}

function getSongFirstBilledArtistName(song = {}) {
  return song.firstBilledArtistName || song.primaryArtistName || getFirstBilledArtistName(song.artistName || song.artist);
}

function getSongFirstBilledArtistId(song = {}) {
  return song.firstBilledArtistId || song.primaryArtistId || song.artistId || getSongFirstBilledArtistName(song);
}

function getNumberOrFallback(value, fallbackValue = 0) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallbackValue;
}

function getTrackedRelease(release, albumProgress) {
  const releaseId = getReleaseId(release);
  const releaseName = release.name || release.title;

  return albumProgress[releaseId] || albumProgress[releaseName] || null;
}

function getReleaseProgress(release, albumProgress, songProgress) {
  const trackedRelease = getTrackedRelease(release, albumProgress);
  const releaseId = getReleaseId(release);
  const releaseName = release.name || release.title || trackedRelease?.name;
  const releaseArtistId = release.artistId || release.firstBilledArtistId || trackedRelease?.artistId || trackedRelease?.firstBilledArtistId;
  const releaseArtistName = release.artistName || release.firstBilledArtistName || trackedRelease?.artistName || trackedRelease?.firstBilledArtistName;

  const trackedSongs = Object.values(songProgress || {}).filter((song) => {
    const sameAlbum = song.albumId === releaseId || song.albumName === releaseName;
    const sameFirstBilledArtist = !releaseArtistId && !releaseArtistName
      ? true
      : getSongFirstBilledArtistId(song) === releaseArtistId || getSongFirstBilledArtistName(song) === releaseArtistName;

    return sameAlbum && sameFirstBilledArtist;
  });

  const fallbackTotalTracks = trackedSongs.length || release.songs?.length || 0;
  const fallbackListenedTracks = trackedSongs.filter((song) => Number(song.playCount) > 0).length;
  const totalTracks = getNumberOrFallback(release.totalTracks, fallbackTotalTracks);
  const listenedTracks = getNumberOrFallback(release.listenedTracks, fallbackListenedTracks);

  if (totalTracks > 0) {
    return Math.min(Math.max((listenedTracks / totalTracks) * 100, 0), 100);
  }

  if (trackedRelease?.completionPercentage !== undefined) {
    return Math.min(Math.max(Number(trackedRelease.completionPercentage) || 0, 0), 100);
  }

  if (Number(trackedRelease?.playCount) > 0) return 100;

  return Math.min(Math.max(Number(release.progress) || 0, 0), 100);
}

function DiscographyProgressionGrid({ releases = [], onReleaseSelect }) {
  const { albumProgress, songProgress } = useProgression();

  if (!Array.isArray(releases) || releases.length === 0) {
    return (
      <section className="discography-progression" aria-label="Discography progression">
        <div className="discography-progression__empty">
          <h2>No discography loaded yet</h2>
          <p>Choose an artist to view your progress through their releases.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="discography-progression" aria-label="Discography progression">
      <div className="discography-progression__header">
        <div>
          <p className="discography-progression__eyebrow">Discography</p>
          <h2 className="discography-progression__title">Progression Grid</h2>
        </div>
        <p className="discography-progression__count">{releases.length} releases</p>
      </div>

      <div className="discography-progression__grid">
        {releases.map((release) => {
          const progress = getReleaseProgress(release, albumProgress, songProgress);
          const isComplete = progress >= 100;
          const trackedRelease = getTrackedRelease(release, albumProgress);
          const releaseName = release.name || release.title || trackedRelease?.name || "Unknown Release";
          const matchingTrackedSongs = Object.values(songProgress || {}).filter((song) => {
            const sameAlbum = song.albumId === getReleaseId(release) || song.albumName === releaseName;
            const sameFirstBilledArtist = !release.artistId && !release.artistName
              ? true
              : getSongFirstBilledArtistId(song) === release.artistId || getSongFirstBilledArtistName(song) === release.artistName;

            return sameAlbum && sameFirstBilledArtist;
          });
          const totalTracks = getNumberOrFallback(release.totalTracks, matchingTrackedSongs.length || release.songs?.length || 0);
          const listenedTracks = getNumberOrFallback(
            release.listenedTracks,
            matchingTrackedSongs.filter((song) => Number(song.playCount) > 0).length
          );

          return (
            <button
              key={getReleaseId(release) || releaseName}
              type="button"
              className={`discography-card ${isComplete ? "discography-card--complete" : ""}`}
              onClick={() => onReleaseSelect?.(release)}
              disabled={!onReleaseSelect}
            >
              <div className="discography-card__image-wrapper">
                {release.imageUrl ? (
                  <img
                    className="discography-card__image"
                    src={release.imageUrl}
                    alt={`${releaseName} cover`}
                  />
                ) : (
                  <div className="discography-card__placeholder" aria-hidden="true">
                    ♪
                  </div>
                )}
              </div>

              <div className="discography-card__body">
                <h3 className="discography-card__title">{releaseName}</h3>
                <p className="discography-card__meta">
                  {release.releaseYear || "Unknown year"}
                  {release.type ? ` • ${release.type}` : ""}
                </p>
                <p className="discography-card__meta">
                  {listenedTracks} / {totalTracks} songs listened
                </p>

                <div
                  className="discography-card__progress"
                  role="progressbar"
                  aria-label={`${Math.round(progress)}% listened`}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={Math.round(progress)}
                >
                  <div
                    className="discography-card__progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="discography-card__status">
                  {isComplete ? "Complete" : `${Math.round(progress)}% listened`}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default DiscographyProgressionGrid;