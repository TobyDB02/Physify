

import { useState } from "react";
import { usePlayer } from "../../context/PlayerContext.jsx";
import { useQueue } from "../../context/QueueContext.jsx";
import "../../styles/layout.css";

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
  const { clearCurrentPlayback } = usePlayer();
  const [clearError, setClearError] = useState("");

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
            <div className="queue-current-track">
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