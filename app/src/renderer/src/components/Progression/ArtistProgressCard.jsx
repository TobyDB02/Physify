import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/progression.css";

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

function ArtistProgressCard({ artist, onViewDiscography, viewDiscographyLabel = "Sync Discography" }) {
  const { artistProgress, albumProgress, songProgress } = useProgression();

  if (!artist) {
    return (
      <section className="artist-progress-card artist-progress-card--empty">
        <h2>No artist selected</h2>
        <p>Search for an artist to view your listening progress.</p>
      </section>
    );
  }

  const artistName = artist.name || "Unknown Artist";
  const artistId = artist.id || artist.artistId || artistName;
  const trackedArtist = artistProgress[artistId] || artistProgress[artistName] || null;

  const trackedSongs = Object.values(songProgress || {}).filter((song) => {
    const firstBilledArtistId = getSongFirstBilledArtistId(song);
    const firstBilledArtistName = getSongFirstBilledArtistName(song);

    return firstBilledArtistId === artistId || firstBilledArtistName === artistName;
  });

  const trackedAlbumIdsFromSongs = new Set(
    trackedSongs.map((song) => song.albumId || song.albumName || "Unknown Album")
  );

  const trackedAlbums = Object.values(albumProgress || {}).filter((album) => {
    const albumId = album.id || album.albumId || album.name;

    return trackedAlbumIdsFromSongs.has(albumId) || trackedAlbumIdsFromSongs.has(album.name);
  });

  const fallbackTotalReleases = trackedAlbumIdsFromSongs.size || trackedAlbums.length || 0;
  const fallbackCompletedReleases = trackedAlbums.filter((album) => Number(album.playCount) > 0).length;
  const fallbackTotalTracks = trackedSongs.length || 0;
  const fallbackListenedTracks = trackedArtist?.songsListened
    ? Object.keys(trackedArtist.songsListened).length
    : trackedSongs.filter((song) => Number(song.playCount) > 0).length;

  const totalReleases = getNumberOrFallback(artist.totalReleases, fallbackTotalReleases);
  const completedReleases = getNumberOrFallback(artist.completedReleases, fallbackCompletedReleases);
  const totalTracks = getNumberOrFallback(artist.totalTracks, fallbackTotalTracks);
  const listenedTracks = getNumberOrFallback(artist.listenedTracks, fallbackListenedTracks);

  const releaseProgress = totalReleases > 0
    ? Math.min((completedReleases / totalReleases) * 100, 100)
    : 0;

  const trackProgress = totalTracks > 0
    ? Math.min((listenedTracks / totalTracks) * 100, 100)
    : 0;

  return (
    <section className="artist-progress-card" aria-label={`${artistName} progress summary`}>
      <div className="artist-progress-card__image-wrapper">
        {artist.imageUrl ? (
          <img
            className="artist-progress-card__image"
            src={artist.imageUrl}
            alt={`${artistName} profile`}
          />
        ) : (
          <div className="artist-progress-card__placeholder" aria-hidden="true">
            ♪
          </div>
        )}
      </div>

      <div className="artist-progress-card__content">
        <p className="artist-progress-card__eyebrow">Artist Progress</p>
        <h2 className="artist-progress-card__name">{artistName}</h2>

        {artist.genres?.length > 0 && (
          <p className="artist-progress-card__genres">
            {artist.genres.slice(0, 3).join(" • ")}
          </p>
        )}

        <div className="artist-progress-card__stats">
          <div>
            <strong>{completedReleases}</strong>
            <span>Completed releases</span>
          </div>
          <div>
            <strong>{totalReleases}</strong>
            <span>Total albums</span>
          </div>
          <div>
            <strong>{totalTracks}</strong>
            <span>Total songs</span>
          </div>
          <div>
            <strong>{listenedTracks}</strong>
            <span>Tracks listened</span>
          </div>
          <div>
            <strong>{Math.round(trackProgress)}%</strong>
            <span>Track completion</span>
          </div>
        </div>

        <div className="artist-progress-card__progress-group">
          <div className="artist-progress-card__progress-label">
            <span>Release completion</span>
            <strong>{Math.round(releaseProgress)}%</strong>
          </div>
          <div
            className="artist-progress-card__progress"
            role="progressbar"
            aria-label={`${Math.round(releaseProgress)}% release completion`}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={Math.round(releaseProgress)}
          >
            <div
              className="artist-progress-card__progress-fill"
              style={{ width: `${releaseProgress}%` }}
            />
          </div>
        </div>

        <div className="artist-progress-card__progress-group">
          <div className="artist-progress-card__progress-label">
            <span>Track completion</span>
            <strong>{Math.round(trackProgress)}%</strong>
          </div>
          <div
            className="artist-progress-card__progress"
            role="progressbar"
            aria-label={`${Math.round(trackProgress)}% track completion`}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={Math.round(trackProgress)}
          >
            <div
              className="artist-progress-card__progress-fill"
              style={{ width: `${trackProgress}%` }}
            />
          </div>
        </div>

        <button
          className="artist-progress-card__button"
          type="button"
          onClick={() => onViewDiscography?.(artist)}
          disabled={!onViewDiscography}
          aria-disabled={!onViewDiscography}
        >
          {viewDiscographyLabel}
        </button>
      </div>
    </section>
  );
}

export default ArtistProgressCard;
