import { useEffect } from "react";
import PlayerControls from "./PlayerControls";
import { usePlayer } from "../../context/PlayerContext.jsx";
import { useQueue } from "../../context/QueueContext.jsx";
import "../../styles/simplified.css";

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

function SimplifiedPlayer() {
  const { currentTrack, isPlaying, togglePlayback } = usePlayer();
  const { queue = [], currentIndex = -1, playQueueTrackAtIndex } = useQueue();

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

        const playPauseButton = document.querySelector(
          ".simplified-controls-row .player-control-button.play-pause, .simplified-controls-row button[aria-label*='Play'], .simplified-controls-row button[aria-label*='Pause']"
        );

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
  const artistName = currentTrack?.artist || "Connect to Spotify";
  const albumName = currentTrack?.album || "Album name will appear here";
  const albumCover = currentTrack?.albumCover;
  const hasLocalTrack = Boolean(currentTrack?.title || currentTrack?.uri);

  return (
    <section className="simplified-player-panel" aria-label="Simplified player">
      <div className="simplified-cover-placeholder">
        {albumCover ? (
          <img src={albumCover} alt={`${albumName} album cover`} />
        ) : (
          <span>Album Cover</span>
        )}
      </div>

      <div className="simplified-track-info">
        <p className="eyebrow-text">{isPlaying ? "Now playing" : "Paused"}</p>
        <h2>{trackTitle}</h2>
        <p>{artistName}</p>
        <p className="simplified-album-name">{albumName}</p>
      </div>

      <div className="simplified-controls-row" aria-label="Simplified playback controls">
        <PlayerControls disabled={!hasLocalTrack} />
      </div>
    </section>
  );
}

export default SimplifiedPlayer;
