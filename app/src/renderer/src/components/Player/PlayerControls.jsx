import { useState } from "react";
import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/layout.css";

function PlayerControls({ disabled = false }) {
  const { isPlaying, togglePlayPause, skipToPrevious, skipToNext } = usePlayer();
  const [controlError, setControlError] = useState("");
  const [isControlLoading, setIsControlLoading] = useState(false);

  async function handlePlayPause() {
    if (disabled || isControlLoading) return;

    setIsControlLoading(true);
    setControlError("");

    try {
      const endpoint = isPlaying
        ? "http://127.0.0.1:5050/api/spotify/pause"
        : "http://127.0.0.1:5050/api/spotify/play";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Spotify playback control failed");
      }

      togglePlayPause();
    } catch (err) {
      setControlError(err.message);
    } finally {
      setIsControlLoading(false);
    }
  }

  async function handlePreviousTrack() {
    if (disabled || isControlLoading) return;

    setIsControlLoading(true);
    setControlError("");

    try {
      const response = await fetch("http://127.0.0.1:5050/api/spotify/previous", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Failed to skip to previous Spotify track");
      }

      skipToPrevious();
    } catch (err) {
      setControlError(err.message);
    } finally {
      setIsControlLoading(false);
    }
  }

  async function handleNextTrack() {
    if (disabled || isControlLoading) return;

    setIsControlLoading(true);
    setControlError("");

    try {
      const response = await fetch("http://127.0.0.1:5050/api/spotify/next", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Failed to skip to next Spotify track");
      }

      skipToNext();
    } catch (err) {
      setControlError(err.message);
    } finally {
      setIsControlLoading(false);
    }
  }

  const controlsDisabled = disabled || isControlLoading;

  return (
    <div className="player-controls" aria-label="Playback controls">
      <button
        className="player-control-button"
        type="button"
        aria-label="Previous track"
        onClick={handlePreviousTrack}
        disabled={controlsDisabled}
      >
        ⏮
      </button>

      <button
        className="player-control-button primary"
        type="button"
        aria-label={isPlaying ? "Pause" : "Play"}
        onClick={handlePlayPause}
        disabled={controlsDisabled}
      >
        {isControlLoading ? "…" : isPlaying ? "⏸" : "▶"}
      </button>

      <button
        className="player-control-button"
        type="button"
        aria-label="Next track"
        onClick={handleNextTrack}
        disabled={controlsDisabled}
      >
        ⏭
      </button>

      {controlError && <p className="player-control-error">{controlError}</p>}
    </div>
  );
}

export default PlayerControls;
