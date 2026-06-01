import "../../styles/layout.css";

function PlayerControls() {
  return (
    <div className="player-controls" aria-label="Playback controls">
      <button className="player-control-button" type="button" aria-label="Previous track">
        ⏮
      </button>

      <button className="player-control-button primary" type="button" aria-label="Play or pause">
        ▶
      </button>

      <button className="player-control-button" type="button" aria-label="Next track">
        ⏭
      </button>
    </div>
  );
}

export default PlayerControls;
