import PlayerControls from "./PlayerControls";
import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/simplified.css";

function SimplifiedPlayer() {
  const { currentTrack, isPlaying, isSpotifyConnected } = usePlayer();

  const trackTitle = currentTrack?.title || "No track playing";
  const artistName = currentTrack?.artist || "Connect to Spotify";
  const albumName = currentTrack?.album || "Album name will appear here";
  const albumCover = currentTrack?.albumCover;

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

      <PlayerControls disabled={!isSpotifyConnected} />
    </section>
  );
}

export default SimplifiedPlayer;
