import { useEffect, useState } from "react";
import { usePlayer } from "../../context/PlayerContext.jsx";
import { useQueue } from "../../context/QueueContext.jsx";
import "../../styles/layout.css";

function getTrackDurationMs(track) {
  if (!track) {
    return 0;
  }

  return Number(
    track.durationMs ||
    track.duration_ms ||
    track.duration ||
    track.trackDurationMs ||
    0
  );
}

function getTrackProgressMs(track) {
  if (!track) {
    return 0;
  }

  return Number(
    track.progressMs ||
    track.progress_ms ||
    track.currentProgressMs ||
    track.playbackProgressMs ||
    0
  );
}

function QueueOverlay() {
  const {
    queue,
    currentIndex,
    currentQueueTrack,
    queuedUpcomingTracks,
    isQueueExpanded,
    queueError,
    toggleQueueExpanded,
    playQueueTrackAtIndex,
    clearQueue
  } = useQueue();
  const { clearCurrentPlayback, isPlaying } = usePlayer();
  const [clearError, setClearError] = useState("");
  const [trackProgressStartedAt, setTrackProgressStartedAt] = useState(Date.now());
  const [baseTrackProgressMs, setBaseTrackProgressMs] = useState(0);
  const [currentTimeMs, setCurrentTimeMs] = useState(Date.now());

  useEffect(() => {
    setTrackProgressStartedAt(Date.now());
    setBaseTrackProgressMs(getTrackProgressMs(currentQueueTrack));
    setCurrentTimeMs(Date.now());
  }, [currentQueueTrack?.uri, currentQueueTrack?.id]);

  useEffect(() => {
    if (!isQueueExpanded || !currentQueueTrack || !isPlaying) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setCurrentTimeMs(Date.now());
    }, 500);

    return () => {
      window.clearInterval(timer);
    };
  }, [currentQueueTrack, isPlaying, isQueueExpanded]);

  useEffect(() => {
    if (!currentQueueTrack) {
      return;
    }

    if (isPlaying) {
      setTrackProgressStartedAt(Date.now());
      return;
    }

    setBaseTrackProgressMs((previousProgressMs) => {
      return previousProgressMs + Math.max(Date.now() - trackProgressStartedAt, 0);
    });
  }, [currentQueueTrack, isPlaying, trackProgressStartedAt]);

  useEffect(() => {
    if (!isQueueExpanded) {
      return undefined;
    }

    function handlePointerDown(event) {
      const clickedInsideProtectedArea = event.target.closest(
        ".player-bar, .sidebar, .topbar, .queue-container, .queue-overlay"
      );

      if (clickedInsideProtectedArea) {
        return;
      }

      toggleQueueExpanded();
    }

    window.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isQueueExpanded, toggleQueueExpanded]);

  async function handleClearQueue() {
    setClearError("");

    try {
      await fetch("http://127.0.0.1:5050/api/spotify/pause", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({})
      });
    } catch (err) {
      setClearError("Queue cleared, but Spotify playback could not be paused.");
    }

    clearQueue();
    clearCurrentPlayback();
  }

  const hasQueue = queue.length > 0;
  const currentTrackDurationMs = getTrackDurationMs(currentQueueTrack);
  const elapsedTrackProgressMs = baseTrackProgressMs + Math.max(currentTimeMs - trackProgressStartedAt, 0);
  const currentTrackProgressPercentage = currentTrackDurationMs > 0
    ? Math.min((elapsedTrackProgressMs / currentTrackDurationMs) * 100, 100)
    : 0;

  if (!hasQueue) return null;

  return (
    <div className="queue-container" aria-label="Playback queue">
      {isQueueExpanded && (
        <div className="queue-overlay">
          <div className="queue-overlay-header">
            <strong>Queue</strong>
            <button className="queue-clear-button" type="button" onClick={handleClearQueue}>
              Clear
            </button>
          </div>

          {currentQueueTrack && (
            <div
              className="queue-current-track"
              style={{ "--queue-current-track-progress": `${currentTrackProgressPercentage}%` }}
            >
              <span>Now Playing</span>
              <strong>{currentQueueTrack.title}</strong>
              <small>{currentQueueTrack.artist}</small>
            </div>
          )}

          <div className="queue-track-list">
            {queuedUpcomingTracks.length ? (
              queuedUpcomingTracks.map((track, index) => {
                const realQueueIndex = currentIndex + index + 1;

                return (
                  <button
                    className="queue-track-button"
                    type="button"
                    key={`${track.uri}-${realQueueIndex}`}
                    onClick={() => playQueueTrackAtIndex(realQueueIndex, queue)}
                  >
                    <span>{track.trackNumber || realQueueIndex + 1}</span>
                    <div>
                      <strong>{track.title}</strong>
                      <small>{track.artist}</small>
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="queue-empty-message">No upcoming tracks.</p>
            )}
          </div>

          {(queueError || clearError) && <p className="queue-error-message">{queueError || clearError}</p>}
        </div>
      )}

      <button
        className="queue-toggle-button"
        type="button"
        onClick={toggleQueueExpanded}
        aria-label={isQueueExpanded ? "Collapse queue" : "Expand queue"}
      >
        {isQueueExpanded ? "−" : "+"}
      </button>
    </div>
  );
}

export default QueueOverlay;