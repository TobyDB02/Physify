import PlayerControls from "./PlayerControls";
import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/layout.css";

function PlayerBar() {
  const { currentTrack, activeDevice, isSpotifyConnected } = usePlayer();

  const trackTitle = currentTrack?.title || "No track playing";
  const trackArtist = currentTrack?.artist || "Connect to Spotify to view current playback";
  const deviceName = activeDevice?.name || "No active Spotify device";
  const deviceType = activeDevice?.type ? ` · ${activeDevice.type}` : "";

  return (
    <footer className="player-bar">
      <div className="player-track-info">
        <h3>{trackTitle}</h3>
        <p>{trackArtist}</p>
      </div>

      <PlayerControls />

      <div className="player-device-info">
        <p>{isSpotifyConnected ? "Connected Device" : "Device"}</p>
        <strong>{deviceName}{deviceType}</strong>
      </div>
    </footer>
  );
}

export default PlayerBar;