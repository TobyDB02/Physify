import { useEffect, useState } from "react";
import PlayerControls from "./PlayerControls";
import QueueOverlay from "./QueueOverlay";
import { usePlayer } from "../../context/PlayerContext.jsx";
import { useQueue } from "../../context/QueueContext.jsx";
import "../../styles/layout.css";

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

function PlayerBar() {
  const {
    currentTrack,
    activeDevice,
    isSpotifyConnected,
    isPlaying,
    playerLoading,
    playerError,
    refreshSpotifyPlayer,
    togglePlayback
  } = usePlayer();
  const { queue = [], currentIndex = -1, playQueueTrackAtIndex } = useQueue();
  const [isMinimised, setIsMinimised] = useState(true);
  const [isCompactLayout, setIsCompactLayout] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 800px)");

    function handleLayoutChange(event) {
      setIsCompactLayout(event.matches);

      if (!event.matches) {
        setIsMinimised(true);
      }
    }

    setIsCompactLayout(mediaQuery.matches);

    if (!mediaQuery.matches) {
      setIsMinimised(true);
    }

    mediaQuery.addEventListener("change", handleLayoutChange);

    return () => {
      mediaQuery.removeEventListener("change", handleLayoutChange);
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (isEditableShortcutTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();

        if (togglePlayback) {
          togglePlayback();
          return;
        }

        const playPauseButton = document.querySelector(".player-control-button.play-pause, .player-controls button[aria-label*='Play'], .player-controls button[aria-label*='Pause']");

        if (playPauseButton) {
          playPauseButton.click();
        }

        return;
      }

      if (event.key === "ArrowLeft") {
        const previousQueueIndex = currentIndex - 1;

        if (previousQueueIndex < 0 || !playQueueTrackAtIndex) {
          return;
        }

        event.preventDefault();
        playQueueTrackAtIndex(previousQueueIndex);
        return;
      }

      if (event.key === "ArrowRight") {
        const nextQueueIndex = currentIndex + 1;

        if (nextQueueIndex >= queue.length || !playQueueTrackAtIndex) {
          return;
        }

        event.preventDefault();
        playQueueTrackAtIndex(nextQueueIndex);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [currentIndex, playQueueTrackAtIndex, queue.length, togglePlayback]);

  const trackTitle = currentTrack?.title || "No track playing";
  const trackArtist = currentTrack?.artist || "Connect to Spotify to view current playback";
  const deviceName = activeDevice?.name || "No active Spotify device";
  const deviceType = activeDevice?.type ? ` · ${activeDevice.type}` : "";
  const hasLocalTrack = Boolean(currentTrack?.title || currentTrack?.uri);
  const playbackStatus = isPlaying ? "Now playing" : "Paused";
  const controlsDisabled = !hasLocalTrack;

  return (
    <footer className={isCompactLayout && isMinimised ? "player-bar minimised" : "player-bar"}>
      {isCompactLayout && (
        <button
          className="player-minimise-button"
          type="button"
          onClick={() => setIsMinimised((previousValue) => !previousValue)}
          aria-label={isMinimised ? "Expand player bar" : "Minimise player bar"}
        >
          {isMinimised ? "+" : "−"}
        </button>
      )}

      <div className="player-track-info">
        <div className="player-track-title-row">
          <div>
            <h3>{trackTitle}</h3>
            <p>{trackArtist}</p>
          </div>

          <QueueOverlay />
        </div>

        {hasLocalTrack && <span className="player-playback-status">{playbackStatus}</span>}
      </div>

      <PlayerControls disabled={controlsDisabled} />

      <div className="player-device-info">
        <p>{isSpotifyConnected ? "Connected Device" : hasLocalTrack ? "Local Playback" : "Device"}</p>
        <strong>{isSpotifyConnected ? `${deviceName}${deviceType}` : hasLocalTrack ? "Using OS media controls" : `${deviceName}${deviceType}`}</strong>
        <button
          className="player-refresh-button"
          type="button"
          onClick={() => refreshSpotifyPlayer({ force: true })}
          disabled={playerLoading}
        >
          {playerLoading ? "Syncing..." : "Sync"}
        </button>
        {playerError && <span className="player-error-message">{playerError}</span>}
      </div>
    </footer>
  );
}

export default PlayerBar;