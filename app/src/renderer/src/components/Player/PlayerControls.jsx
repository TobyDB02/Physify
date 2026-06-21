import { useState } from "react";
import { usePlayer } from "../../context/PlayerContext.jsx";
import { useQueue } from "../../context/QueueContext.jsx";
import "../../styles/layout.css";

function PlayerControls({ disabled = false }) {
  const { activeDevice, isPlaying, setIsPlaying } = usePlayer();
  const {
    queue,
    playNextQueuedTrack,
    playPreviousQueuedTrack,
    setQueuePaused,
    setQueueResumed
  } = useQueue();
  const [controlError, setControlError] = useState("");
  const [showSpotifyPlayHint, setShowSpotifyPlayHint] = useState(false);
  const [isControlLoading, setIsControlLoading] = useState(false);

  async function sendSpotifyControlRequest(endpoint, fallbackErrorMessage) {
    const response = await fetch(`http://127.0.0.1:5050/api/spotify/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        deviceId: activeDevice?.id || undefined
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.details || errorData?.error || fallbackErrorMessage);
    }
  }

  async function handlePlayPause() {
    if (disabled || isControlLoading) return;

    setIsControlLoading(true);
    setControlError("");
    setShowSpotifyPlayHint(false);

    try {
      await sendSpotifyControlRequest(isPlaying ? "pause" : "play", "Spotify playback control failed");

      if (isPlaying) {
        setQueuePaused();
      } else {
        setQueueResumed();
      }

      setIsPlaying(!isPlaying);
    } catch {
      setShowSpotifyPlayHint(true);
    } finally {
      setIsControlLoading(false);
    }
  }

  async function handlePreviousTrack() {
    if (disabled || isControlLoading) return;

    setIsControlLoading(true);
    setControlError("");
    setShowSpotifyPlayHint(false);

    try {
      if (queue.length > 0) {
        playPreviousQueuedTrack();
      } else {
        await sendSpotifyControlRequest("previous", "Failed to skip to previous Spotify track");
        setIsPlaying(true);
      }
    } catch (err) {
      setControlError(err.message || "Failed to skip to previous Spotify track");
    } finally {
      setIsControlLoading(false);
    }
  }

  async function handleNextTrack() {
    if (disabled || isControlLoading) return;

    setIsControlLoading(true);
    setControlError("");
    setShowSpotifyPlayHint(false);

    try {
      if (queue.length > 0) {
        playNextQueuedTrack();
      } else {
        await sendSpotifyControlRequest("next", "Failed to skip to next Spotify track");
        setIsPlaying(true);
      }
    } catch (err) {
      setControlError(err.message || "Failed to skip to next Spotify track");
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

      <div className="player-play-button-wrap">
        {showSpotifyPlayHint && (
          <div className="player-play-error-bubble" role="alert">
            Opps! It seems you are not connected to spotify. Please 'Open' Spotify, and then press play then pause on any song in Spotify. Then enjoy Physify!
          </div>
        )}

        <button
          className="player-control-button primary"
          type="button"
          aria-label={isPlaying ? "Pause" : "Play"}
          onClick={handlePlayPause}
          disabled={controlsDisabled}
        >
          {isControlLoading ? "…" : isPlaying ? "⏸" : "▶"}
        </button>
      </div>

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
