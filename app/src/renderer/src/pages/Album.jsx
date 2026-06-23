import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext.jsx";
import { useQueue } from "../context/QueueContext.jsx";
import { useProgression } from "../context/ProgressionContext.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";
import { getSongsWithHeatmapData } from "../components/Stats/AlbumHeatmap.jsx";


import "../styles/albums.css";

const HEATMAP_STYLE_OPTIONS = ["green", "pink", "blue", "orange", "greyscale", "hot-cold"];
const DEFAULT_HEATMAP_STYLE = "green";

function isEditableShortcutTarget(target) {
  if (!target) {
    return false;
  }

  const tagName = target.tagName?.toLowerCase();

  return tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target.isContentEditable;
}

function isUsableGenre(value = "") {
  const genre = String(value).trim();

  return genre.length > 0 && genre.toLowerCase() !== "unknown";
}

function getStoredAlbumGenres(album = {}) {
  const genres = [];

  if (Array.isArray(album.genres)) {
    album.genres.forEach((genre) => {
      if (isUsableGenre(genre)) {
        genres.push(String(genre).trim());
      }
    });
  }

  if (isUsableGenre(album.genre)) {
    genres.unshift(String(album.genre).trim());
  }

  return Array.from(new Set(genres));
}

function findLocalAlbumById(albums = [], albumId = "") {
  return albums.find((album) => {
    return album.id === albumId ||
      album.albumId === albumId ||
      album.uri === `spotify:album:${albumId}` ||
      album.contextUri === `spotify:album:${albumId}`;
  }) || null;
}

function getPreferredAlbumGenre(localAlbum = null, selectedAlbum = null) {
  const localGenres = getStoredAlbumGenres(localAlbum || {});

  if (localGenres.length > 0) {
    return localGenres[0];
  }

  const selectedAlbumGenres = getStoredAlbumGenres(selectedAlbum || {});

  if (selectedAlbumGenres.length > 0) {
    return selectedAlbumGenres[0];
  }

  return "Unknown";
}

function clampTowerWidth(width = 0) {
  return Math.max(0, Math.min(Number(width) || 0, 100));
}

function getTowerX(width = 0, side = "left") {
  const safeWidth = clampTowerWidth(width);
  const halfWidth = safeWidth / 2;

  return side === "right" ? 50 + halfWidth : 50 - halfWidth;
}

function createSmoothTowerSidePath(points = []) {
  if (points.length === 0) {
    return "";
  }

  return points.reduce((path, point, index) => {
    if (index === 0) {
      return `M ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
    }

    const previousPoint = points[index - 1];
    const controlY = (previousPoint.y + point.y) / 2;

    return `${path} C ${previousPoint.x.toFixed(2)} ${controlY.toFixed(2)}, ${point.x.toFixed(2)} ${controlY.toFixed(2)}, ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }, "");
}


function getHeatmapTowerPath(rows = []) {
  if (rows.length === 0) {
    return "";
  }

  const rightSidePoints = [];
  const leftSidePoints = [];

  rows.forEach((row, index) => {
    const rowTop = index * 100;
    const rowMiddle = rowTop + 50;
    const rowBottom = rowTop + 100;

    rightSidePoints.push(
      { x: getTowerX(row.topWidth, "right"), y: rowTop },
      { x: getTowerX(row.width, "right"), y: rowMiddle },
      { x: getTowerX(row.bottomWidth, "right"), y: rowBottom }
    );

    leftSidePoints.push(
      { x: getTowerX(row.topWidth, "left"), y: rowTop },
      { x: getTowerX(row.width, "left"), y: rowMiddle },
      { x: getTowerX(row.bottomWidth, "left"), y: rowBottom }
    );
  });

  const rightPath = createSmoothTowerSidePath(rightSidePoints);
  const leftPath = createSmoothTowerSidePath([...leftSidePoints].reverse()).replace(/^M/, "L");

  return `${rightPath} ${leftPath} Z`;
}

function getHeatmapTowerEdgePaths(rows = []) {
  if (rows.length === 0) {
    return { leftPath: "", rightPath: "" };
  }

  const rightSidePoints = [];
  const leftSidePoints = [];

  rows.forEach((row, index) => {
    const rowTop = index * 100;
    const rowMiddle = rowTop + 50;
    const rowBottom = rowTop + 100;

    rightSidePoints.push(
      { x: getTowerX(row.topWidth, "right"), y: rowTop },
      { x: getTowerX(row.width, "right"), y: rowMiddle },
      { x: getTowerX(row.bottomWidth, "right"), y: rowBottom }
    );

    leftSidePoints.push(
      { x: getTowerX(row.topWidth, "left"), y: rowTop },
      { x: getTowerX(row.width, "left"), y: rowMiddle },
      { x: getTowerX(row.bottomWidth, "left"), y: rowBottom }
    );
  });

  return {
    leftPath: createSmoothTowerSidePath(leftSidePoints),
    rightPath: createSmoothTowerSidePath(rightSidePoints)
  };
}


function getHeatmapTowerTickRows(rows = []) {
  return rows.map((row, index) => {
    const rowMiddle = index * 100 + 50;
    const safeWidth = clampTowerWidth(row.width || 0);
    const tickWidth = Math.max(14, Math.min(safeWidth * 0.42, 38));
    const tickHeight = 20;

    return {
      key: `${row.key}-tick`,
      y: rowMiddle,
      x1: 50 - tickWidth / 2,
      x2: 50 + tickWidth / 2,
      y1: rowMiddle - tickHeight / 2,
      y2: rowMiddle + tickHeight / 2
    };
  });
}

function getHeatmapTowerRunArrows(rows = []) {
  const arrows = [];
  const minimumRunLength = 3;
  const relationshipThreshold = 0.5;
  let runStartIndex = null;

  rows.forEach((row, index) => {
    const hasNextRow = index < rows.length - 1;
    const nextRow = hasNextRow ? rows[index + 1] : null;
    const isHighListeningLevel = row.heatLevel === 4 || row.heatLevel === 5;
    const isNextSameHighLevel = nextRow ? nextRow.heatLevel === row.heatLevel : false;
    const isCloseToNext = hasNextRow && row.relationshipToNext < relationshipThreshold;

    if (isHighListeningLevel && isNextSameHighLevel && isCloseToNext) {
      if (runStartIndex === null) {
        runStartIndex = index;
      }
      return;
    }

    if (runStartIndex !== null) {
      const runEndIndex = index;
      const runLength = runEndIndex - runStartIndex + 1;

      if (runLength >= minimumRunLength) {
        const startY = runStartIndex * 100 + 50;
        const endY = runEndIndex * 100 + 50;
        const arrowX = 50;
        const controlY = (startY + endY) / 2;
        const startX = arrowX;
        const endX = arrowX;

        arrows.push({
          key: `heatmap-run-${runStartIndex}-${runEndIndex}`,
          d: `M ${startX.toFixed(2)} ${startY.toFixed(2)} C ${arrowX.toFixed(2)} ${controlY.toFixed(2)}, ${arrowX.toFixed(2)} ${controlY.toFixed(2)}, ${endX.toFixed(2)} ${endY.toFixed(2)}`
        });
      }

      runStartIndex = null;
    }
  });

  return arrows;
}

function Album() {
  const { albumId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const albumFromNavigation = location.state?.album || null;
  const { playTrack, setIsPlaying } = usePlayer();
  const { startQueue } = useQueue();
  const { songProgress } = useProgression();
  const { albums: libraryAlbums = [] } = useLibrary();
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
  const [showHeatmap, setShowHeatmap] = useState(() => {
    return window.localStorage.getItem("physify-album-heatmap-view") === "true";
  });
  const [showHeatmapDetail, setShowHeatmapDetail] = useState(() => {
    return window.localStorage.getItem("physify-album-heatmap-detail-view") !== "false";
  });
  const [showHeatmapSettings, setShowHeatmapSettings] = useState(false);
  const [showHeatmapStyleMenu, setShowHeatmapStyleMenu] = useState(false);
  const [heatmapStyle, setHeatmapStyle] = useState(() => {
    const savedHeatmapStyle = window.localStorage.getItem("physify-album-heatmap-style");

    return HEATMAP_STYLE_OPTIONS.includes(savedHeatmapStyle) ? savedHeatmapStyle : DEFAULT_HEATMAP_STYLE;
  });
  useEffect(() => {
    window.localStorage.setItem("physify-album-heatmap-view", String(showHeatmap));
  }, [showHeatmap]);

  useEffect(() => {
    window.localStorage.setItem("physify-album-heatmap-detail-view", String(showHeatmapDetail));
  }, [showHeatmapDetail]);

  useEffect(() => {
    window.localStorage.setItem("physify-album-heatmap-style", heatmapStyle);
  }, [heatmapStyle]);

  const localLibraryAlbum = useMemo(() => {
    return findLocalAlbumById(libraryAlbums, albumId);
  }, [albumId, libraryAlbums]);

  const displayedAlbumGenre = useMemo(() => {
    return getPreferredAlbumGenre(localLibraryAlbum, selectedAlbum);
  }, [localLibraryAlbum, selectedAlbum]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (isEditableShortcutTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key !== "Backspace") {
        return;
      }

      event.preventDefault();
      navigate(-1);
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [navigate]);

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

  const trackHeatmapData = useMemo(() => {
    const songs = selectedAlbum?.songs || [];
    const songsWithPlayCounts = songs.map((song) => ({
      ...song,
      playCount: getSongPlayCount(song)
    }));
    const songsWithHeatmapData = getSongsWithHeatmapData(songsWithPlayCounts);

    return songsWithHeatmapData.reduce((heatmapDataMap, song) => {
      const songKey = song.id || song.uri || song.title;

      if (songKey) {
        heatmapDataMap[songKey] = {
          heatLevel: song.heatLevel || 0,
          heatmapShape: song.heatmapShape || null
        };
      }

      return heatmapDataMap;
    }, {});
  }, [selectedAlbum, songProgress]);

  const trackHeatmapRows = useMemo(() => {
    const songs = selectedAlbum?.songs || [];

    return songs.map((song, index) => {
      const songKey = song.id || song.uri || song.title;
      const heatmapData = songKey ? trackHeatmapData[songKey] : null;
      const heatmapShape = heatmapData?.heatmapShape || {
        topWidth: 0,
        width: 0,
        bottomWidth: 0,
        playedFraction: 0,
        relationshipToPrevious: 0,
        relationshipToNext: 0
      };

      return {
        key: songKey || `${song.title || "track"}-${index}`,
        heatLevel: heatmapData?.heatLevel || 0,
        topWidth: heatmapShape.topWidth || 0,
        width: heatmapShape.width || 0,
        bottomWidth: heatmapShape.bottomWidth || 0,
        playedFraction: heatmapShape.playedFraction || 0,
        relationshipToNext: heatmapShape.relationshipToNext || 0
      };
    });
  }, [selectedAlbum, trackHeatmapData]);

  const heatmapTowerPath = useMemo(() => {
    return getHeatmapTowerPath(trackHeatmapRows);
  }, [trackHeatmapRows]);

  const heatmapTowerEdges = useMemo(() => {
    return getHeatmapTowerEdgePaths(trackHeatmapRows);
  }, [trackHeatmapRows]);


  const heatmapTowerTickRows = useMemo(() => {
    return getHeatmapTowerTickRows(trackHeatmapRows);
  }, [trackHeatmapRows]);

  const heatmapTowerRunArrows = useMemo(() => {
    return getHeatmapTowerRunArrows(trackHeatmapRows);
  }, [trackHeatmapRows]);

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

  function hasSongBeenPlayed(song) {
    return getSongPlayCount(song) > 0;
  }

  function getSongDurationSeconds(song) {
    if (song.durationSeconds) return song.durationSeconds;
    if (song.durationMs) return Math.floor(song.durationMs / 1000);
    if (song.duration_ms) return Math.floor(song.duration_ms / 1000);
    if (song.duration) return song.duration;

    return 0;
  }

  function formatSongDuration(song) {
    const durationSeconds = getSongDurationSeconds(song);

    if (!durationSeconds) return "--m --s";

    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;

    return `${minutes}m ${seconds}s`;
  }

  function getHeatmapData(song) {
    const songKey = song.id || song.uri || song.title;

    if (!songKey) {
      return null;
    }

    return trackHeatmapData[songKey] || null;
  }

  function getHeatmapLevel(song) {
    return getHeatmapData(song)?.heatLevel || 0;
  }

  function getHeatmapShape(song) {
    return getHeatmapData(song)?.heatmapShape || {
      topWidth: 0,
      width: 0,
      bottomWidth: 0,
      playedFraction: 0,
      relationshipToPrevious: 0,
      relationshipToNext: 0
    };
  }

  function getHeatmapShapeStyle(song) {
    const heatmapShape = getHeatmapShape(song);

    return {
      "--heatmap-top-width": `${heatmapShape.topWidth || 0}%`,
      "--heatmap-mid-width": `${heatmapShape.width || 0}%`,
      "--heatmap-bottom-width": `${heatmapShape.bottomWidth || 0}%`
    };
  }

  function getTrackRowClassName(song) {
    const classNames = ["track-row", "track-row-button"];
    if (!hasSongBeenPlayed(song)) {
      classNames.push("track-row-unplayed");
    }
    if (showHeatmap) {
      classNames.push("track-row-heatmap", `track-row-heatmap-level-${getHeatmapLevel(song)}`);
    }

    return classNames.join(" ");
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
            <p>Loading...</p>
          ) : (
            <p>{displayedAlbumGenre} · {albumStats.completionPercentage}% listened</p>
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

            <button
              className={`secondary-button album-heatmap-toggle${showHeatmap ? " album-heatmap-toggle-active" : ""}`}
              type="button"
              onClick={() => setShowHeatmap((currentValue) => !currentValue)}
            >
              {showHeatmap ? "Hide Heatmap" : "View Heatmap"}
            </button>

            {showHeatmap && (
              <div className={`album-heatmap-scale heatmap-style-${heatmapStyle}`} aria-label="Heatmap scale">
                <span>Least played</span>
                <div className="album-heatmap-scale-cell track-row-heatmap-level-0" />
                <div className="album-heatmap-scale-cell track-row-heatmap-level-1" />
                <div className="album-heatmap-scale-cell track-row-heatmap-level-2" />
                <div className="album-heatmap-scale-cell track-row-heatmap-level-3" />
                <div className="album-heatmap-scale-cell track-row-heatmap-level-4" />
                <div className="album-heatmap-scale-cell track-row-heatmap-level-5" />
                <span>Most played</span>
                <div className="album-heatmap-settings-wrapper">
                  <button
                    className={`secondary-button album-heatmap-toggle${showHeatmapSettings ? " album-heatmap-toggle-active" : ""}`}
                    type="button"
                    onClick={() => setShowHeatmapSettings((currentValue) => !currentValue)}
                    aria-expanded={showHeatmapSettings}
                  >
                    Heatmap Settings
                  </button>

                  {showHeatmapSettings && (
                    <div className="album-heatmap-settings-menu">
                      <button
                        className={`album-heatmap-settings-option${showHeatmapDetail ? " album-heatmap-settings-option-active" : ""}`}
                        type="button"
                        onClick={() => setShowHeatmapDetail((currentValue) => !currentValue)}
                      >
                        Show Detail
                      </button>

                      <button
                        className={`album-heatmap-settings-option${showHeatmapStyleMenu ? " album-heatmap-settings-option-active" : ""}`}
                        type="button"
                        onClick={() => setShowHeatmapStyleMenu((currentValue) => !currentValue)}
                        aria-expanded={showHeatmapStyleMenu}
                      >
                        Heatmap Style
                      </button>

                      {showHeatmapStyleMenu && (
                        <div className="album-heatmap-style-list" aria-label="Heatmap style options">
                          {HEATMAP_STYLE_OPTIONS.map((styleOption) => (
                            <button
                              className={`album-heatmap-style-option album-heatmap-style-option-${styleOption}${heatmapStyle === styleOption ? " album-heatmap-style-option-active" : ""}`}
                              type="button"
                              key={styleOption}
                              onClick={() => setHeatmapStyle(styleOption)}
                              aria-label={`Use ${styleOption} heatmap style`}
                              aria-pressed={heatmapStyle === styleOption}
                            >
                              <span className="album-heatmap-style-preview-cell track-row-heatmap-level-0" />
                              <span className="album-heatmap-style-preview-cell track-row-heatmap-level-1" />
                              <span className="album-heatmap-style-preview-cell track-row-heatmap-level-2" />
                              <span className="album-heatmap-style-preview-cell track-row-heatmap-level-3" />
                              <span className="album-heatmap-style-preview-cell track-row-heatmap-level-4" />
                              <span className="album-heatmap-style-preview-cell track-row-heatmap-level-5" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {playbackError && (
            <p className="album-playback-error">
              {playbackError}
            </p>
          )}
        </div>
      </section>

      <section className={`track-list-section${showHeatmap ? ` track-list-section-heatmap heatmap-style-${heatmapStyle}` : ""}`}>
        <h2>{showHeatmap ? "Track Heatmap" : "Track List"}</h2>

        <div className={`track-list${showHeatmap ? " track-list-heatmap" : ""}`}>
          {showHeatmap && showHeatmapDetail && trackHeatmapRows.length > 0 && (
            <div className="track-heatmap-tower" aria-hidden="true">
              <svg
                className="track-heatmap-tower-svg"
                viewBox={`0 0 100 ${trackHeatmapRows.length * 100}`}
                preserveAspectRatio="none"
                focusable="false"
              >
                <path className="track-heatmap-tower-path" d={heatmapTowerPath} />
                <defs>
                  <marker
                    id="heatmap-run-arrow-head"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="4"
                    orient="auto"
                    markerUnits="strokeWidth"
                  >
                    <path d="M 0 0 L 8 4 L 0 8 Z" className="track-heatmap-run-arrow-head" />
                  </marker>
                </defs>
                {heatmapTowerRunArrows.map((arrow) => (
                  <path
                    className="track-heatmap-run-arrow"
                    d={arrow.d}
                    key={arrow.key}
                    markerEnd="url(#heatmap-run-arrow-head)"
                  />
                ))}
                <path className="track-heatmap-tower-outline" d={heatmapTowerEdges.leftPath} />
                <path className="track-heatmap-tower-outline" d={heatmapTowerEdges.rightPath} />
                {heatmapTowerTickRows.map((tick) => (
                  <g className="track-heatmap-tower-tick-group" key={tick.key}>
                    <line
                      className="track-heatmap-tower-tick"
                      x1={tick.x1}
                      x2={tick.x2}
                      y1={tick.y}
                      y2={tick.y}
                    />
                    <line
                      className="track-heatmap-tower-tick-end"
                      x1={tick.x1}
                      x2={tick.x1}
                      y1={tick.y1}
                      y2={tick.y2}
                    />
                    <line
                      className="track-heatmap-tower-tick-end"
                      x1={tick.x2}
                      x2={tick.x2}
                      y1={tick.y1}
                      y2={tick.y2}
                    />
                  </g>
                ))}
              </svg>
            </div>
          )}

          {selectedAlbum?.songs?.length ? (
            selectedAlbum.songs.map((song, index) => (
              <button
                className={getTrackRowClassName(song)}
                type="button"
                key={song.id || song.title}
                onClick={() => handlePlayTrack(song)}
                disabled={!song.uri}
                aria-label={`Play ${song.title}`}
              >
                <span>{song.trackNumber || index + 1}</span>
                <strong>{song.title}</strong>
                {showHeatmap && (
                  <span
                    className="track-heatmap-spacer"
                    aria-label={`Heatmap intensity level ${getHeatmapLevel(song)} out of 5`}
                  />
                )}
                <span className="track-duration">{formatSongDuration(song)}</span>
                <span className={`track-play-state${hasSongBeenPlayed(song) ? " track-played" : " track-unplayed"}`}>
                  {hasSongBeenPlayed(song) ? "✓" : "✕"}
                </span>
              </button>
            ))
          ) : albumRetryMessage ? (
            <div className="track-row">
              <span>-</span>
              <strong>Loading Tracks</strong>
              {showHeatmap && <span className="track-heatmap-spacer" aria-label="Heatmap intensity level 0 out of 5" />}
              <span className="track-duration">--m --s</span>
              <span className="track-play-state track-unplayed">✕</span>
            </div>
          ) : (
            <div className="track-row">
              <span>-</span>
              <strong>No Tracks Loaded. Please Refresh</strong>
              {showHeatmap && <span className="track-heatmap-spacer" aria-label="Heatmap intensity level 0 out of 5" />}
              <span className="track-duration">--m --s</span>
              <span className="track-play-state track-unplayed">✕</span>
            </div>
          )}
        </div>
      </section>

    </main>
  );
}

export default Album;