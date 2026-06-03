import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "./PlayerContext.jsx";
import { useProgression } from "./ProgressionContext.jsx";
import { useStats } from "./StatsContext.jsx";


const QueueContext = createContext(null);

function getFirstBilledArtistName(artistName = "") {
  return String(artistName)
    .split(/,| & | feat\.? | ft\.? | featuring /i)[0]
    .trim() || "Unknown Artist";
}

function normaliseQueueTrack(track, fallbackAlbum = {}) {
  const artistName = track.artist || track.artistName || fallbackAlbum.artistName || "Unknown Artist";
  const firstBilledArtistName = track.firstBilledArtistName || track.primaryArtistName || getFirstBilledArtistName(artistName);
  const firstBilledArtistId = track.firstBilledArtistId || track.primaryArtistId || track.artistId || fallbackAlbum.artistId || firstBilledArtistName;

  const albumImageUrl = track.albumImageUrl ||
    track.albumCover ||
    track.coverImage ||
    track.imageUrl ||
    track.images?.[0]?.url ||
    fallbackAlbum.albumImageUrl ||
    fallbackAlbum.albumCover ||
    fallbackAlbum.coverImage ||
    fallbackAlbum.imageUrl ||
    fallbackAlbum.images?.[0]?.url ||
    null;

  return {
    id: track.id || track.uri || `${track.title}-${track.trackNumber || "track"}`,
    albumId: track.albumId || fallbackAlbum.id || null,
    artistId: firstBilledArtistId,
    artistName,
    firstBilledArtistId,
    firstBilledArtistName,
    title: track.title || "Unknown Track",
    artist: firstBilledArtistName,
    album: track.album || track.albumName || fallbackAlbum.title || "Unknown Album",
    albumImageUrl,
    albumCover: albumImageUrl,
    coverImage: albumImageUrl,
    imageUrl: albumImageUrl,
    uri: track.uri || null,
    durationMs: Number(track.durationMs) || Number(track.duration_ms) || (track.durationSeconds ? Number(track.durationSeconds) * 1000 : 60000),
    durationSeconds: Number(track.durationSeconds) || Math.round((Number(track.durationMs) || Number(track.duration_ms) || 60000) / 1000),
    progressMs: track.progressMs || 0,
    trackNumber: track.trackNumber || null
  };
}

export function QueueProvider({ children }) {
  const { playTrack, setIsPlaying, isPlaying } = usePlayer();
  const { recordCompletedTrack } = useProgression();
  const { recordCompletedTrack: recordCompletedTrackStats } = useStats();
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isQueueExpanded, setIsQueueExpanded] = useState(false);
  const [queueError, setQueueError] = useState("");
  const [currentStartedAt, setCurrentStartedAt] = useState(null);
  const [pausedProgressMs, setPausedProgressMs] = useState(0);
  const songEndTimerRef = useRef(null);

  const currentQueueTrack = currentIndex >= 0 ? queue[currentIndex] : null;
  const queuedUpcomingTracks = currentIndex >= 0 ? queue.slice(currentIndex + 1) : queue;

  const clearSongEndTimer = useCallback(() => {
    if (songEndTimerRef.current) {
      window.clearTimeout(songEndTimerRef.current);
      songEndTimerRef.current = null;
    }
  }, []);

  const sendTrackToSpotify = useCallback(async (track) => {
    if (!track?.uri) {
      throw new Error("This queued track does not have a Spotify URI.");
    }

    const response = await fetch("http://127.0.0.1:5050/api/spotify/play", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        uri: track.uri
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.details || errorData?.error || "Failed to play queued Spotify track");
    }
  }, []);

  const playQueueTrackAtIndex = useCallback(async (nextIndex, nextQueue = queue) => {
    const nextTrack = nextQueue[nextIndex];

    if (!nextTrack) return;

    clearSongEndTimer();
    setQueueError("");

    try {
      await sendTrackToSpotify(nextTrack);
      setCurrentIndex(nextIndex);
      setPausedProgressMs(0);
      setCurrentStartedAt(Date.now());
      setIsPlaying(true);
      playTrack({
        ...nextTrack,
        progressMs: 0
      });
    } catch (err) {
      setQueueError(err.message || "Failed to play queued track");
    }
  }, [clearSongEndTimer, playTrack, queue, sendTrackToSpotify, setIsPlaying]);

  const playNextQueuedTrack = useCallback(() => {
    setCurrentIndex((previousIndex) => {
      const nextIndex = previousIndex + 1;
      const nextTrack = queue[nextIndex];

      if (!nextTrack) {
        clearSongEndTimer();
        setCurrentStartedAt(null);
        setPausedProgressMs(0);
        setIsPlaying(false);
        return previousIndex;
      }

      window.setTimeout(() => {
        playQueueTrackAtIndex(nextIndex, queue);
      }, 0);

      return previousIndex;
    });
  }, [clearSongEndTimer, playQueueTrackAtIndex, queue, setIsPlaying]);

  const playPreviousQueuedTrack = useCallback(() => {
    if (currentIndex <= 0) return;

    playQueueTrackAtIndex(currentIndex - 1, queue);
  }, [currentIndex, playQueueTrackAtIndex, queue]);

  const startQueue = useCallback(async (tracks, fallbackAlbum = {}, startIndex = 0) => {
    const playableTracks = (tracks || [])
      .map((track) => normaliseQueueTrack(track, fallbackAlbum))
      .filter((track) => track.uri);

    if (!playableTracks.length) {
      setQueueError("No playable tracks were found for this album.");
      return;
    }

    setQueue(playableTracks);
    setIsQueueExpanded(false);
    await playQueueTrackAtIndex(startIndex, playableTracks);
  }, [playQueueTrackAtIndex]);

  const clearQueue = useCallback(() => {
    clearSongEndTimer();
    setQueue([]);
    setCurrentIndex(-1);
    setCurrentStartedAt(null);
    setPausedProgressMs(0);
    setQueueError("");
    setIsQueueExpanded(false);
  }, [clearSongEndTimer]);

  const toggleQueueExpanded = useCallback(() => {
    setIsQueueExpanded((previousValue) => !previousValue);
  }, []);

  const setQueuePaused = useCallback(() => {
    if (!currentStartedAt) return;

    const elapsedMs = Date.now() - currentStartedAt;
    setPausedProgressMs((previousProgress) => previousProgress + elapsedMs);
    setCurrentStartedAt(null);
    clearSongEndTimer();
  }, [clearSongEndTimer, currentStartedAt]);

  const setQueueResumed = useCallback(() => {
    if (!currentQueueTrack) return;

    setCurrentStartedAt(Date.now());
  }, [currentQueueTrack]);

  useEffect(() => {
    clearSongEndTimer();

    if (!isPlaying || !currentQueueTrack?.durationMs || !currentStartedAt) return;

    const elapsedSinceStartMs = Date.now() - currentStartedAt;
    const totalProgressMs = pausedProgressMs + elapsedSinceStartMs;
    const remainingMs = Math.max(currentQueueTrack.durationMs - totalProgressMs, 1000);

    songEndTimerRef.current = window.setTimeout(() => {
      recordCompletedTrack(currentQueueTrack);
      recordCompletedTrackStats(currentQueueTrack);
      playNextQueuedTrack();
    }, remainingMs);

    return clearSongEndTimer;
  }, [clearSongEndTimer, currentQueueTrack, currentStartedAt, isPlaying, pausedProgressMs, playNextQueuedTrack, recordCompletedTrack, recordCompletedTrackStats]);

  const value = useMemo(() => ({
    queue,
    currentIndex,
    currentQueueTrack,
    queuedUpcomingTracks,
    isQueueExpanded,
    queueError,
    currentStartedAt,
    pausedProgressMs,
    startQueue,
    clearQueue,
    toggleQueueExpanded,
    playNextQueuedTrack,
    playPreviousQueuedTrack,
    playQueueTrackAtIndex,
    setQueuePaused,
    setQueueResumed
  }), [
    queue,
    currentIndex,
    currentQueueTrack,
    queuedUpcomingTracks,
    isQueueExpanded,
    queueError,
    currentStartedAt,
    pausedProgressMs,
    startQueue,
    clearQueue,
    toggleQueueExpanded,
    playNextQueuedTrack,
    playPreviousQueuedTrack,
    playQueueTrackAtIndex,
    setQueuePaused,
    setQueueResumed
  ]);

  return (
    <QueueContext.Provider value={value}>
      {children}
    </QueueContext.Provider>
  );
}

export function useQueue() {
  const context = useContext(QueueContext);

  if (!context) {
    throw new Error("useQueue must be used within a QueueProvider");
  }

  return context;
}