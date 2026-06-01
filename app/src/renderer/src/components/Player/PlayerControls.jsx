import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/layout.css";

function PlayerControls() {
  const { isPlaying, togglePlayPause, skipToPrevious, skipToNext } = usePlayer();

  return (
    <div className="player-controls" aria-label="Playback controls">
      <button
        className="player-control-button"
        type="button"
        aria-label="Previous track"
        onClick={skipToPrevious}
      >
        ⏮
      </button>

      <button
        className="player-control-button primary"
        type="button"
        aria-label={isPlaying ? "Pause" : "Play"}
        onClick={togglePlayPause}
      >
        {isPlaying ? "⏸" : "▶"}
      </button>

      <button
        className="player-control-button"
        type="button"
        aria-label="Next track"
        onClick={skipToNext}
      >
        ⏭
      </button>
    </div>
  );
}

export default PlayerControls;
