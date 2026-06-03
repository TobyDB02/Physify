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

function normaliseArtistName(value = "") {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function releaseMatchesArtist(release = {}, selectedArtistId = "", selectedArtistName = "") {
  if (!selectedArtistId && !selectedArtistName) return true;

  const selectedName = normaliseArtistName(selectedArtistName);
  const releaseArtistIds = [
    release.artistId,
    release.firstBilledArtistId,
    release.primaryArtistId
  ].filter(Boolean);
  const releaseArtistNames = [
    release.artistName,
    release.firstBilledArtistName,
    release.primaryArtistName,
    release.artist
  ].filter(Boolean);

  return releaseArtistIds.includes(selectedArtistId) ||
    releaseArtistNames.some((artistName) => normaliseArtistName(artistName) === selectedName);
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

function DiscographyProgressionGrid({
  releases = [],
  onReleaseSelect,
  hasLoadedFullDiscography = false,
  selectedArtistId = "",
  selectedArtistName = ""
}) {
  const { albumProgress, songProgress } = useProgression();

  const hasSpotifyDiscography = Boolean(hasLoadedFullDiscography) && Array.isArray(releases) && releases.length > 0;
  const locallyTrackedReleases = Object.values(albumProgress || {}).map((album) => ({
    ...album,
    id: album.id || album.albumId || album.name,
    name: album.name || album.albumName || album.title || "Unknown Release",
    title: album.title || album.name || album.albumName || "Unknown Release",
    artistId: album.artistId || album.firstBilledArtistId || album.primaryArtistId || "",
    artistName: album.artistName || album.firstBilledArtistName || album.primaryArtistName || album.artist || "",
    firstBilledArtistId: album.firstBilledArtistId || album.artistId || album.primaryArtistId || "",
    firstBilledArtistName: album.firstBilledArtistName || album.artistName || album.primaryArtistName || album.artist || "",
    imageUrl: album.imageUrl || album.coverImage || album.albumCover || album.cover || "",
    coverImage: album.coverImage || album.imageUrl || album.albumCover || album.cover || "",
    totalTracks: album.totalTracks || album.songs?.length || 0,
    isLocalOnly: true
  }));
  const artistFilteredReleases = (hasSpotifyDiscography ? releases : locallyTrackedReleases).filter((release) => {
    return releaseMatchesArtist(release, selectedArtistId, selectedArtistName);
  });
  const displayedReleases = artistFilteredReleases;

  if (displayedReleases.length === 0) {
    return null;
  }

  return (
    <section className="discography-progression" aria-label="Discography progression">
      <div className="discography-progression__header">
        <div>
          <p className="discography-progression__eyebrow">Discography</p>
          <h2 className="discography-progression__title">Progression Grid</h2>
        </div>
        <p className="discography-progression__count">{displayedReleases.length} releases</p>
      </div>

      <div className="discography-progression__grid">
        {displayedReleases.map((release) => {
          const progress = getReleaseProgress(release, albumProgress, songProgress);
          const isComplete = progress >= 100;
          const trackedRelease = getTrackedRelease(release, albumProgress);
          const releaseName = release.name || release.title || trackedRelease?.name || "Unknown Release";
          const releaseImageUrl = release.imageUrl || release.coverImage || release.images?.[0]?.url || "";
          const shouldLockDetails = !hasSpotifyDiscography || release.isLocalOnly;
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
              className={`discography-card ${isComplete ? "discography-card--complete" : ""} ${shouldLockDetails ? "discography-card--locked" : ""}`}
              onClick={() => onReleaseSelect?.(release)}
              disabled={!onReleaseSelect}
            >
              <div className="discography-card__image-wrapper">
                {releaseImageUrl ? (
                  <img
                    className="discography-card__image"
                    src={releaseImageUrl}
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

                {shouldLockDetails ? (
                  <p className="discography-card__locked-message">Update discography to view</p>
                ) : (
                  <>
                    <p className="discography-card__meta">
                      {release.releaseYear || "Unknown year"}
                      {release.type ? ` • ${release.type}` : ""}
                    </p>
                    <p className="discography-card__meta">
                      {listenedTracks} / {totalTracks}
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
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default DiscographyProgressionGrid;