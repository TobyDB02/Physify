

import { createContext, useContext, useMemo, useState } from "react";

const PlayerContext = createContext(null);

const demoTrack = {
  id: "demo-track-001",
  title: "No track playing",
  artist: "Connect to Spotify",
  album: "Physify Demo",
  albumCover: null,
  durationMs: 0,
  progressMs: 0
};

function PlayerProvider({ children }) {
  const [currentTrack, setCurrentTrack] = useState(demoTrack);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeDevice, setActiveDevice] = useState(null);
  const [isSpotifyConnected, setIsSpotifyConnected] = useState(false);

  function togglePlayPause() {
    setIsPlaying((previousValue) => !previousValue);
  }

  function playTrack(track) {
    setCurrentTrack(track);
    setIsPlaying(true);
  }

  function pauseTrack() {
    setIsPlaying(false);
  }

  function skipToNext() {
    console.log("Skip to next track placeholder");
  }

  function skipToPrevious() {
    console.log("Skip to previous track placeholder");
  }

  function connectSpotify() {
    setIsSpotifyConnected(true);
    setActiveDevice({
      id: "demo-device-001",
      name: "Demo Spotify Device",
      type: "Computer"
    });
  }

  function disconnectSpotify() {
    setIsSpotifyConnected(false);
    setActiveDevice(null);
    setCurrentTrack(demoTrack);
    setIsPlaying(false);
  }

  const value = useMemo(
    () => ({
      currentTrack,
      isPlaying,
      activeDevice,
      isSpotifyConnected,
      setCurrentTrack,
      setActiveDevice,
      setIsSpotifyConnected,
      togglePlayPause,
      playTrack,
      pauseTrack,
      skipToNext,
      skipToPrevious,
      connectSpotify,
      disconnectSpotify
    }),
    [currentTrack, isPlaying, activeDevice, isSpotifyConnected]
  );

  return (
    <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
  );
}

function usePlayer() {
  const context = useContext(PlayerContext);

  if (!context) {
    throw new Error("usePlayer must be used inside a PlayerProvider");
  }

  return context;
}

export { PlayerProvider, usePlayer };