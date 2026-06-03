import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const StatsContext = createContext(null);

const initialStats = {
  totalMinutesListened: 0,
  artistsTracked: 0,
  songsTracked: 0,
  albumsTracked: 0,
  playlistsTracked: 0,
  topArtist: null,
  topSong: null,
  topAlbum: null
};

function StatsProvider({ children }) {
  const [stats, setStats] = useState(initialStats);
  const [songStats, setSongStats] = useState({});
  const [albumStats, setAlbumStats] = useState({});
  const [artistStats, setArtistStats] = useState({});
  const [playlistStats, setPlaylistStats] = useState({});

  const [hasLoadedStats, setHasLoadedStats] = useState(false);
  const [statsStorageError, setStatsStorageError] = useState("");
  const skipInitialSaveRef = useRef(true);

  useEffect(() => {
    let ignoreRequest = false;

    async function loadSavedStats() {
      try {
        const response = await fetch("http://127.0.0.1:5050/api/local-data/stats");
        const savedStats = await response.json();

        if (!response.ok) {
          throw new Error(savedStats.details || savedStats.error || "Failed to load saved stats");
        }

        if (ignoreRequest) return;

        setStats({
          ...initialStats,
          ...(savedStats.calculatedStats || savedStats.stats || {})
        });
        setSongStats(savedStats.songStats || {});
        setAlbumStats(savedStats.albumStats || {});
        setArtistStats(savedStats.artistStats || {});
        setPlaylistStats(savedStats.playlistStats || {});
        setStatsStorageError("");
      } catch (err) {
        if (!ignoreRequest) {
          setStatsStorageError(err.message);
        }
      } finally {
        if (!ignoreRequest) {
          setHasLoadedStats(true);
        }
      }
    }

    loadSavedStats();

    return () => {
      ignoreRequest = true;
    };
  }, []);

  const calculatedStats = useMemo(() => {
    const songs = Object.values(songStats);
    const albums = Object.values(albumStats);
    const artists = Object.values(artistStats);
    const playlists = Object.values(playlistStats);

    const topSong = songs.toSorted((a, b) => b.playCount - a.playCount)[0] || null;
    const topAlbum = albums.toSorted((a, b) => b.playCount - a.playCount)[0] || null;
    const topArtist = artists.toSorted((a, b) => b.totalSeconds - a.totalSeconds)[0] || null;

    return {
      ...stats,
      songsTracked: songs.length,
      albumsTracked: albums.length,
      artistsTracked: artists.length,
      playlistsTracked: playlists.length,
      topSong,
      topAlbum,
      topArtist
    };
  }, [stats, songStats, albumStats, artistStats, playlistStats]);

  useEffect(() => {
    if (!hasLoadedStats) return;

    if (skipInitialSaveRef.current) {
      skipInitialSaveRef.current = false;
      return;
    }

    const saveTimeout = window.setTimeout(async () => {
      try {
        const statsData = {
          calculatedStats,
          songStats,
          albumStats,
          artistStats,
          playlistStats
        };

        const response = await fetch("http://127.0.0.1:5050/api/local-data/stats", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(statsData)
        });

        const savedStats = await response.json();

        if (!response.ok) {
          throw new Error(savedStats.details || savedStats.error || "Failed to save stats");
        }

        setStatsStorageError("");
      } catch (err) {
        setStatsStorageError(err.message);
      }
    }, 500);

    return () => window.clearTimeout(saveTimeout);
  }, [
    hasLoadedStats,
    calculatedStats,
    songStats,
    albumStats,
    artistStats,
    playlistStats
  ]);

  function recordListen({
    songId,
    songName,
    albumId,
    albumName,
    artistId,
    artistName,
    playlistId = null,
    playlistName = null,
    listenedSeconds = 0
  }) {
    if (!songId) return;

    const safeAlbumId = albumId || albumName || "unknown-album";
    const safeArtistId = artistId || artistName || "unknown-artist";
    const safeSongName = songName || "Unknown Track";
    const safeAlbumName = albumName || "Unknown Album";
    const safeArtistName = artistName || "Unknown Artist";

    const safeListenedSeconds = Number(listenedSeconds) || 0;
    const listenedMinutes = Math.max(1, Math.ceil(safeListenedSeconds / 60));

    setSongStats((previousStats) => ({
      ...previousStats,
      [songId]: {
        id: songId,
        name: safeSongName,
        albumId: safeAlbumId,
        albumName: safeAlbumName,
        artistId: safeArtistId,
        artistName: safeArtistName,
        playCount: (previousStats[songId]?.playCount || 0) + 1,
        totalSeconds: (previousStats[songId]?.totalSeconds || 0) + safeListenedSeconds
      }
    }));

    setAlbumStats((previousStats) => ({
      ...previousStats,
      [safeAlbumId]: {
        id: safeAlbumId,
        name: safeAlbumName,
        artistId: safeArtistId,
        artistName: safeArtistName,
        playCount: (previousStats[safeAlbumId]?.playCount || 0) + 1,
        totalSeconds: (previousStats[safeAlbumId]?.totalSeconds || 0) + safeListenedSeconds
      }
    }));

    setArtistStats((previousStats) => ({
      ...previousStats,
      [safeArtistId]: {
        id: safeArtistId,
        name: safeArtistName,
        totalSeconds: (previousStats[safeArtistId]?.totalSeconds || 0) + safeListenedSeconds
      }
    }));

    if (playlistId) {
      setPlaylistStats((previousStats) => ({
        ...previousStats,
        [playlistId]: {
          id: playlistId,
          name: playlistName,
          totalSeconds: (previousStats[playlistId]?.totalSeconds || 0) + safeListenedSeconds
        }
      }));
    }

    setStats((previousStats) => ({
      ...previousStats,
      totalMinutesListened: previousStats.totalMinutesListened + listenedMinutes
    }));
  }

  function recordCompletedTrack(track) {
    if (!track) return;

    recordListen({
      songId: track.id || track.uri,
      songName: track.title || track.name,
      albumId: track.albumId,
      albumName: track.album || track.albumName,
      artistId: track.artistId,
      artistName: track.artist || track.artistName,
      listenedSeconds: Number(track.durationSeconds) || Math.round((Number(track.durationMs) || 0) / 1000) || 60
    });
  }

  function resetStats() {
    setStats(initialStats);
    setSongStats({});
    setAlbumStats({});
    setArtistStats({});
    setPlaylistStats({});
  }

  const value = useMemo(
    () => ({
      stats: calculatedStats,
      songStats,
      albumStats,
      artistStats,
      playlistStats,
      hasLoadedStats,
      statsStorageError,
      recordListen,
      recordCompletedTrack,
      resetStats
    }),
    [
      calculatedStats,
      songStats,
      albumStats,
      artistStats,
      playlistStats,
      hasLoadedStats,
      statsStorageError
    ]
  );

  return <StatsContext.Provider value={value}>{children}</StatsContext.Provider>;
}

function useStats() {
  const context = useContext(StatsContext);

  if (!context) {
    throw new Error("useStats must be used inside a StatsProvider");
  }

  return context;
}

export { StatsProvider, useStats };