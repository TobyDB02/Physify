import PlayerControls from "./PlayerControls";
import QueueOverlay from "./QueueOverlay";
import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/simplified.css";

function SimplifiedPlayer() {
  const { currentTrack, isPlaying } = usePlayer();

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
        <QueueOverlay />
      </div>
    </section>
  );
}

export default SimplifiedPlayer;
