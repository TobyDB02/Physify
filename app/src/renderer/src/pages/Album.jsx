import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import AlbumHeatmap from "../components/Stats/AlbumHeatmap";
import { usePlayer } from "../context/PlayerContext.jsx";
import { useQueue } from "../context/QueueContext.jsx";
import { useProgression } from "../context/ProgressionContext.jsx";
import "../styles/albums.css";

function Album() {
  const { albumId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const albumFromNavigation = location.state?.album || null;
  const { playTrack, setIsPlaying } = usePlayer();
  const { startQueue } = useQueue();
  const { songProgress } = useProgression();
  const [selectedAlbum, setSelectedAlbum] = useState(() => {
    if (!albumFromNavigation) return null;

    return createAlbumFromSearchResult(albumFromNavigation);
  });
  const [albumLoading, setAlbumLoading] = useState(false);
  const [albumRetryMessage, setAlbumRetryMessage] = useState("");
  const [albumError, setAlbumError] = useState("");
  const [playbackError, setPlaybackError] = useState("");
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [devicesLoading, setDevicesLoading] = useState(false);

  useEffect(() => {
    async function loadAlbum() {
      if (!albumId) return;

      setAlbumLoading(!albumFromNavigation);
      setAlbumRetryMessage("Loading tracks...");
      setAlbumError("");
      setPlaybackError("");

      if (albumFromNavigation) {
        setSelectedAlbum((currentAlbum) => currentAlbum || createAlbumFromSearchResult(albumFromNavigation));
        setAlbumRetryMessage("Loading tracks...");
      }

      try {
        const data = await fetchAlbumWithRetries(albumId);
        setSelectedAlbum(data);
      } catch (err) {
        const isRateLimitError = isSpotifyRateLimitError(err.message);

        if (isRateLimitError && albumId) {
          setSelectedAlbum(createFallbackSpotifyAlbum(albumId));
          setAlbumError("");
          setPlaybackError("Spotify album details are rate-limited, so a playback-only album test view is being shown.");
        } else if (albumFromNavigation) {
          setSelectedAlbum((currentAlbum) => currentAlbum || createAlbumFromSearchResult(albumFromNavigation));
          setAlbumError("");
          setPlaybackError("No tracks loaded. Please refresh.");
        } else {
          setAlbumError(err.message);
          setSelectedAlbum(null);
        }
      } finally {
        setAlbumRetryMessage("");
        setAlbumLoading(false);
      }
    }

    loadAlbum();
  }, [albumId, albumFromNavigation]);

  function createAlbumFromSearchResult(album) {
    return {
      id: album.id,
      title: album.title || "Unknown Album",
      artistName: album.artistName || "Unknown Artist",
      artistId: album.artistId || null,
      releaseDate: album.releaseDate || "",
      totalTracks: album.totalTracks || 0,
      genre: album.genre || "Spotify",
      completionPercentage: album.completionPercentage || 0,
      coverImage: album.coverImage || null,
      spotifyUrl: album.spotifyUrl || null,
      contextUri: album.uri || `spotify:album:${album.id}`,
      songs: album.songs || [],
      isSearchPreviewAlbum: true
    };
  }

  function waitForRetry(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function isSpotifyRateLimitError(message = "") {
    const safeMessage = message.toLowerCase();

    return safeMessage.includes("rate limit") ||
      safeMessage.includes("cooling down") ||
      safeMessage.includes("429") ||
      safeMessage.includes("retry-after");
  }

  function isLocalPacingError(message = "") {
    return message.toLowerCase().includes("paced locally");
  }

  function getRetrySecondsFromMessage(message = "") {
    const retryMatch = message.match(/try again in\s+(\d+)\s+seconds?/i);

    if (!retryMatch) return 10;

    return Number(retryMatch[1]) || 10;
  }

  async function fetchAlbumWithRetries(id, maxAttempts = 3) {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      setAlbumRetryMessage("Loading tracks...");

      try {
        const response = await fetch(`http://127.0.0.1:5050/api/albums/${id}`);

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          const message = errorData?.details || errorData?.error || "Failed to load album";

          throw new Error(message);
        }

        const data = await response.json();

        if (!data || !data.id) {
          throw new Error("Spotify returned no album data");
        }

        return data;
      } catch (err) {
        const isFinalAttempt = attempt === maxAttempts;
        const isLocalPacing = isLocalPacingError(err.message);
        const isRateLimitError = isSpotifyRateLimitError(err.message) && !isLocalPacing;

        if (isLocalPacing) {
          const retrySeconds = getRetrySecondsFromMessage(err.message);
          setAlbumRetryMessage(`Loading tracks... Physify is waiting ${retrySeconds} seconds before checking again.`);
          await waitForRetry(retrySeconds * 1000);
          continue;
        }

        if (isRateLimitError || isFinalAttempt) {
          throw err;
        }

        setAlbumRetryMessage("Loading tracks...");
        await waitForRetry(1500);
      }
    }

    throw new Error("Failed to load album");
  }

  function createFallbackSpotifyAlbum(id) {
    return {
      id,
      title: "Spotify Album Test",
      artistName: "Open in Spotify for full album details",
      genre: "Spotify",
      completionPercentage: 0,
      coverImage: null,
      contextUri: `spotify:album:${id}`,
      songs: [],
      isFallbackAlbum: true
    };
  }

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
        expEarned: 0,
        completionPercentage: 0
      };
    }

    const songs = selectedAlbum.songs || [];
    const songsWithProgress = songs.map((song) => ({
      ...song,
      playCount: getSongPlayCount(song)
    }));
    const totalPlays = songsWithProgress.reduce((total, song) => total + (song.playCount || 0), 0);
    const songsHeard = songsWithProgress.filter((song) => (song.playCount || 0) > 0).length;
    const totalSeconds = songsWithProgress.reduce(
      (total, song) => total + ((song.durationSeconds || song.duration || 0) * (song.playCount || 0)),
      0
    );
    const totalMinutes = Math.floor(totalSeconds / 60);
    const expEarned = totalMinutes;
    const completionPercentage = songsWithProgress.length
      ? Math.round((songsHeard / songsWithProgress.length) * 100)
      : Number(selectedAlbum.completionPercentage) || 0;

    return {
      totalPlays,
      songsHeard,
      totalSongs: songs.length,
      totalMinutes,
      expEarned,
      completionPercentage
    };
  }, [selectedAlbum, songProgress]);

  async function handlePlayAlbum() {
    const albumTracks = selectedAlbum?.songs || [];
    const contextUri = selectedAlbum?.contextUri || (selectedAlbum?.id ? `spotify:album:${selectedAlbum.id}` : null);

    setPlaybackError("");
    setIsPlaying(false);

    if (albumTracks.length > 0) {
      await startQueue(albumTracks, selectedAlbum, 0);
      return;
    }

    if (!contextUri) {
      setPlaybackError("This album does not have a playable track list or Spotify album context.");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:5050/api/spotify/play", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contextUri,
          deviceId: selectedDeviceId || undefined
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Failed to start playback");
      }

      playTrack({
        id: selectedAlbum?.id || "spotify-album-context",
        title: selectedAlbum?.title || "Spotify Album",
        artist: selectedAlbum?.artistName || "Unknown Artist",
        album: selectedAlbum?.title || "Spotify Album",
        albumCover: selectedAlbum?.coverImage || null,
        durationMs: 0,
        progressMs: 0,
        uri: contextUri
      });
    } catch (err) {
      setPlaybackError(err.message);
    }
  }

  async function handlePlayTrack(song) {
    setPlaybackError("");
    setIsPlaying(false);

    if (!song?.uri) {
      setPlaybackError("This track is not playable through Spotify.");
      return;
    }

    try {
      const albumTracks = selectedAlbum?.songs || [];
      const selectedSongIndex = albumTracks.findIndex((albumSong) => {
        return (albumSong.id && albumSong.id === song.id) || (albumSong.uri && albumSong.uri === song.uri);
      });

      await startQueue(
        albumTracks.length ? albumTracks : [song],
        selectedAlbum,
        selectedSongIndex >= 0 ? selectedSongIndex : 0
      );
    } catch (err) {
      setPlaybackError(err.message);
    }
  }

  function getSongPlayCount(song) {
    const songId = song.id || song.uri;

    if (!songId) return song.playCount || 0;

    return songProgress[songId]?.playCount || song.playCount || 0;
  }

  if (albumLoading) {
    return (
      <main className="page album-page">
        <section className="page-header">
          <p className="eyebrow-text">Album details</p>
          <h1>Loading album...</h1>
          <p className="album-retry-message">{albumRetryMessage || "Fetching album details and track list from Spotify."}</p>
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

  if (!selectedAlbum) {
    return (
      <main className="page album-page">
        <section className="page-header album-page-header">
          <button className="secondary-button album-back-button" type="button" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <p className="eyebrow-text">Album details</p>
          <h1>Album not available</h1>
          <p>No album data has been loaded yet. Go back and open the album again.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="page album-page">
      <section className="page-header album-page-header">
        <button className="secondary-button album-back-button" type="button" onClick={() => navigate(-1)}>
          ← Back
        </button>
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

          {selectedAlbum.isFallbackAlbum ? (
            <p>Spotify album metadata is unavailable right now, but playback can still be attempted through the album URI.</p>
          ) : selectedAlbum.isSearchPreviewAlbum && !selectedAlbum.songs?.length ? (
            <p>Showing cached search data now. The track list will appear if Spotify allows the album lookup.</p>
          ) : (
            <p>{selectedAlbum.genre} · {albumStats.completionPercentage}% listened</p>
          )}

          {albumRetryMessage && !albumLoading && (
            <p className="album-retry-message">{albumRetryMessage}</p>
          )}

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

            <button className="secondary-button" type="button" disabled>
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
                <span>{getSongPlayCount(song)} plays</span>
              </button>
            ))
          ) : albumRetryMessage ? (
            <div className="track-row">
              <span>-</span>
              <strong>Loading Tracks</strong>
              <span>Please wait</span>
            </div>
          ) : (
            <div className="track-row">
              <span>-</span>
              <strong>No Tracks Loaded. Please Refresh</strong>
              <span>0 plays</span>
            </div>
          )}
        </div>
      </section>

      {!selectedAlbum.isFallbackAlbum && <AlbumHeatmap album={selectedAlbum} />}
    </main>
  );
}

export default Album;