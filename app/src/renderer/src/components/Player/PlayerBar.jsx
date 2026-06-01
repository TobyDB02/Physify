import PlayerControls from "./PlayerControls";
import "../../styles/layout.css";

function PlayerBar() {
    return (
        <footer className="player-bar">
            <div className="player-track-info">
                <h3>No track playing</h3>
                <p>Connect to Spotify to view current playback</p>
            </div>

            <PlayerControls />

            <div className="player-device-info">
                <p>Device</p>
                <strong>No active Spotify device</strong>
            </div>
        </footer>
    );
}

export default PlayerBar;