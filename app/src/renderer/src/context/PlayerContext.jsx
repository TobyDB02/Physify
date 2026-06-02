import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const PlayerContext = createContext(null);

const demoTrack = {
  id: "demo-track-001",
  title: "No track playing",
  artist: "Connect to Spotify",
  album: "Physify Demo",
  albumCover: null,
  durationMs: 0,
  progressMs: 0
};

const PLAYER_SYNC_COOLDOWN_MS = 10000;
const SONG_END_SYNC_BUFFER_MS = 2000;

function mapSpotifyTrack(track, progressMs = 0) {
  if (!track) return demoTrack;

  return {
    id: track.id,
    title: track.name || "Unknown track",
    artist: track.artists?.map((artist) => artist.name).join(", ") || "Unknown Artist",
    album: track.album?.name || "Unknown Album",
    albumCover: track.album?.images?.[0]?.url || null,
    durationMs: track.duration_ms || 0,
    progressMs: progressMs || 0,
    uri: track.uri || null
  };
}

function PlayerProvider({ children }) {
  const [currentTrack, setCurrentTrack] = useState(demoTrack);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeDevice, setActiveDevice] = useState(null);
  const [isSpotifyConnected, setIsSpotifyConnected] = useState(false);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerError, setPlayerError] = useState("");
  const syncInProgressRef = useRef(false);
  const lastSyncAtRef = useRef(0);
  const songEndSyncTimerRef = useRef(null);

  const refreshSpotifyPlayer = useCallback(async ({ force = false } = {}) => {
    const now = Date.now();

    if (syncInProgressRef.current) return;

    if (!force && now - lastSyncAtRef.current < PLAYER_SYNC_COOLDOWN_MS) return;

    lastSyncAtRef.current = now;
    syncInProgressRef.current = true;
    setPlayerLoading(true);
    setPlayerError("");

    try {
      const profileResponse = await fetch("http://127.0.0.1:5050/api/spotify/me");

      if (!profileResponse.ok) {
        setIsSpotifyConnected(false);
        setActiveDevice(null);
        setCurrentTrack(demoTrack);
        setIsPlaying(false);
        return;
      }

      setIsSpotifyConnected(true);

      const [playbackResponse, devicesResponse] = await Promise.all([
        fetch("http://127.0.0.1:5050/api/spotify/playback"),
        fetch("http://127.0.0.1:5050/api/spotify/devices")
      ]);

      let playbackDevice = null;

      if (playbackResponse.ok) {
        const playbackData = await playbackResponse.json();

        setIsPlaying(Boolean(playbackData?.is_playing));
        setCurrentTrack(mapSpotifyTrack(playbackData?.item, playbackData?.progress_ms));
        playbackDevice = playbackData?.device || null;
      }

      if (devicesResponse.ok) {
        const devicesData = await devicesResponse.json();
        const devices = devicesData.devices || [];
        const fallbackDevice = devices.find((device) => device.is_active) || devices[0] || null;

        setActiveDevice(playbackDevice || fallbackDevice);
      } else {
        setActiveDevice(playbackDevice);
      }
    } catch (err) {
      setPlayerError(err.message);
    } finally {
      syncInProgressRef.current = false;
      setPlayerLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSpotifyPlayer({ force: true });
  }, [refreshSpotifyPlayer]);

  useEffect(() => {
    if (songEndSyncTimerRef.current) {
      window.clearTimeout(songEndSyncTimerRef.current);
      songEndSyncTimerRef.current = null;
    }

    if (!isSpotifyConnected || !isPlaying) return;

    const durationMs = Number(currentTrack?.durationMs) || 0;
    const progressMs = Number(currentTrack?.progressMs) || 0;

    if (durationMs <= 0 || progressMs < 0 || durationMs <= progressMs) return;

    const nextSyncMs = Math.max(
      durationMs - progressMs + SONG_END_SYNC_BUFFER_MS,
      PLAYER_SYNC_COOLDOWN_MS
    );

    songEndSyncTimerRef.current = window.setTimeout(() => {
      refreshSpotifyPlayer({ force: true });
    }, nextSyncMs);

    return () => {
      if (songEndSyncTimerRef.current) {
        window.clearTimeout(songEndSyncTimerRef.current);
        songEndSyncTimerRef.current = null;
      }
    };
  }, [currentTrack?.durationMs, currentTrack?.progressMs, isPlaying, isSpotifyConnected, refreshSpotifyPlayer]);

  useEffect(() => {
    function handleSpotifyMessage(event) {
      if (event.data?.type === "SPOTIFY_CONNECTED") {
        refreshSpotifyPlayer({ force: true });
      }
    }

    window.addEventListener("message", handleSpotifyMessage);

    return () => {
      window.removeEventListener("message", handleSpotifyMessage);
    };
  }, [refreshSpotifyPlayer]);

  function togglePlayPause() {
    setIsPlaying((previousValue) => !previousValue);
  }

  function playTrack(track) {
    setCurrentTrack(track);
    setIsPlaying(true);
  }

  function pauseTrack() {
    setIsPlaying(false);
  }

  function skipToNext() {
    setIsPlaying(true);
    window.setTimeout(() => refreshSpotifyPlayer({ force: true }), 750);
  }

  function skipToPrevious() {
    setIsPlaying(true);
    window.setTimeout(() => refreshSpotifyPlayer({ force: true }), 750);
  }

  function connectSpotify() {
    setIsSpotifyConnected(true);
  }

  function disconnectSpotify() {
    setIsSpotifyConnected(false);
    setActiveDevice(null);
    setCurrentTrack(demoTrack);
    setIsPlaying(false);
    setPlayerError("");
  }

  function clearCurrentPlayback() {
    setCurrentTrack(demoTrack);
    setIsPlaying(false);
    setPlayerError("");
  }

  const value = useMemo(
    () => ({
      currentTrack,
      isPlaying,
      activeDevice,
      isSpotifyConnected,
      playerLoading,
      playerError,
      setCurrentTrack,
      setActiveDevice,
      setIsSpotifyConnected,
      setIsPlaying,
      refreshSpotifyPlayer,
      togglePlayPause,
      playTrack,
      pauseTrack,
      skipToNext,
      skipToPrevious,
      connectSpotify,
      disconnectSpotify,
      clearCurrentPlayback
    }),
    [
      currentTrack,
      isPlaying,
      activeDevice,
      isSpotifyConnected,
      playerLoading,
      playerError,
      refreshSpotifyPlayer
    ]
  );

  return (
    <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
  );
}

function usePlayer() {
  const context = useContext(PlayerContext);

  if (!context) {
    throw new Error("usePlayer must be used inside a PlayerProvider");
  }

  return context;
}

export { PlayerProvider, usePlayer };