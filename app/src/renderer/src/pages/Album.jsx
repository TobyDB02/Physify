import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import AlbumHeatmap from "../components/Stats/AlbumHeatmap";
import "../styles/library.css";

function Album() {
  const { albumId } = useParams();
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [albumLoading, setAlbumLoading] = useState(false);
  const [albumError, setAlbumError] = useState("");
  const [playbackError, setPlaybackError] = useState("");
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [devicesLoading, setDevicesLoading] = useState(false);

  useEffect(() => {
    async function loadAlbum() {
      if (!albumId) return;

      setAlbumLoading(true);
      setAlbumError("");
      setPlaybackError("");

      try {
        const response = await fetch(`http://127.0.0.1:5050/api/albums/${albumId}`);

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(errorData?.details || errorData?.error || "Failed to load album");
        }

        const data = await response.json();
        setSelectedAlbum(data);
      } catch (err) {
        setAlbumError(err.message);
        setSelectedAlbum(null);
      } finally {
        setAlbumLoading(false);
      }
    }

    loadAlbum();
  }, [albumId]);

  async function loadDevices() {
    setDevicesLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:5050/api/spotify/devices");

      if (!response.ok) {
        setDevices([]);
        return;
      }

      const data = await response.json();
      const availableDevices = data.devices || [];
      setDevices(availableDevices);

      const activeDevice = availableDevices.find((device) => device.is_active);

      if (activeDevice) {
        setSelectedDeviceId(activeDevice.id);
      } else if (availableDevices[0]) {
        setSelectedDeviceId(availableDevices[0].id);
      }
    } catch (err) {
      setDevices([]);
    } finally {
      setDevicesLoading(false);
    }
  }

  useEffect(() => {
    loadDevices();
  }, []);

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

  async function handlePlayAlbum() {
    const firstTrack = selectedAlbum?.songs?.[0];

    setPlaybackError("");

    if (!firstTrack?.uri) {
      setPlaybackError("This album does not have a playable first track.");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:5050/api/spotify/play", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          uri: firstTrack.uri,
          deviceId: selectedDeviceId || undefined
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Failed to start playback");
      }
    } catch (err) {
      setPlaybackError(err.message);
    }
  }

  async function handlePlayTrack(song) {
    setPlaybackError("");

    if (!song?.uri) {
      setPlaybackError("This track is not playable through Spotify.");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:5050/api/spotify/play", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          uri: song.uri,
          deviceId: selectedDeviceId || undefined
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Failed to play Spotify track");
      }
    } catch (err) {
      setPlaybackError(err.message);
    }
  }

  if (albumLoading) {
    return (
      <main className="page album-page">
        <section className="page-header">
          <p className="eyebrow-text">Album details</p>
          <h1>Loading album...</h1>
          <p>Fetching album details and track list from Spotify.</p>
        </section>
      </main>
    );
  }

  if (albumError) {
    return (
      <main className="page album-page">
        <section className="page-header">
          <p className="eyebrow-text">Album details</p>
          <h1>Album could not be loaded</h1>
          <p>{albumError}</p>
        </section>
      </main>
    );
  }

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

          <div className="album-device-picker">
            <label htmlFor="album-device-select">Playback device</label>
            <select
              id="album-device-select"
              value={selectedDeviceId}
              onChange={(event) => setSelectedDeviceId(event.target.value)}
              disabled={devicesLoading || devices.length === 0}
            >
              {devices.length === 0 ? (
                <option value="">No Spotify devices found</option>
              ) : (
                devices.map((device) => (
                  <option value={device.id} key={device.id}>
                    {device.name} {device.is_active ? "(active)" : ""}
                  </option>
                ))
              )}
            </select>

            <button className="secondary-button" type="button" onClick={loadDevices}>
              Refresh Devices
            </button>
          </div>

          <div className="album-actions">
            <button className="primary-button" type="button" onClick={handlePlayAlbum}>
              Play Album
            </button>

            <button className="secondary-button" type="button">
              Shuffle
            </button>

            <button className="secondary-button" type="button">
              View Heatmap
            </button>
          </div>

          {playbackError && (
            <p className="album-playback-error">
              {playbackError}
            </p>
          )}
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
              <button
                className="track-row track-row-button"
                type="button"
                key={song.id || song.title}
                onClick={() => handlePlayTrack(song)}
                disabled={!song.uri}
                aria-label={`Play ${song.title}`}
              >
                <span>{song.trackNumber || index + 1}</span>
                <strong>{song.title}</strong>
                <span>{song.playCount || 0} plays</span>
              </button>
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