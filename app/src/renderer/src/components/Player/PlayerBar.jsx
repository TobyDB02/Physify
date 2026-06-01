import { useEffect, useState } from "react";
import PlayerControls from "./PlayerControls";
import { usePlayer } from "../../context/PlayerContext.jsx";
import "../../styles/layout.css";

function PlayerBar() {
  const { currentTrack, activeDevice, isSpotifyConnected } = usePlayer();
  const [isMinimised, setIsMinimised] = useState(false);
  const [isCompactLayout, setIsCompactLayout] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 800px)");

    function handleLayoutChange(event) {
      setIsCompactLayout(event.matches);

      if (!event.matches) {
        setIsMinimised(false);
      }
    }

    setIsCompactLayout(mediaQuery.matches);

    if (!mediaQuery.matches) {
      setIsMinimised(false);
    }

    mediaQuery.addEventListener("change", handleLayoutChange);

    return () => {
      mediaQuery.removeEventListener("change", handleLayoutChange);
    };
  }, []);

  const trackTitle = currentTrack?.title || "No track playing";
  const trackArtist = currentTrack?.artist || "Connect to Spotify to view current playback";
  const deviceName = activeDevice?.name || "No active Spotify device";
  const deviceType = activeDevice?.type ? ` · ${activeDevice.type}` : "";

  return (
    <footer className={isCompactLayout && isMinimised ? "player-bar minimised" : "player-bar"}>
      {isCompactLayout && (
        <button
          className="player-minimise-button"
          type="button"
          onClick={() => setIsMinimised((previousValue) => !previousValue)}
          aria-label={isMinimised ? "Expand player bar" : "Minimise player bar"}
        >
          {isMinimised ? "+" : "−"}
        </button>
      )}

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