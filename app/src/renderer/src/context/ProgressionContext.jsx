

import { createContext, useContext, useMemo, useState } from "react";

const ProgressionContext = createContext(null);

const BASE_EXP_TO_LEVEL = 100;

const starterMilestones = [
  {
    id: "first-listen",
    title: "First Listen",
    description: "Listen to your first Spotify track while Physify is tracking.",
    unlocked: false
  },
  {
    id: "first-album",
    title: "Album Explorer",
    description: "Listen to your first full album.",
    unlocked: false
  },
  {
    id: "hundred-exp",
    title: "Getting Started",
    description: "Earn your first 100 EXP.",
    unlocked: false
  }
];

function calculateLevel(totalExp) {
  return Math.floor(totalExp / BASE_EXP_TO_LEVEL) + 1;
}

function calculateCurrentLevelExp(totalExp) {
  return totalExp % BASE_EXP_TO_LEVEL;
}

function calculateSongExp(durationSeconds) {
  return Math.floor(durationSeconds / 60);
}

function ProgressionProvider({ children }) {
  const [totalExp, setTotalExp] = useState(0);
  const [milestones, setMilestones] = useState(starterMilestones);
  const [songProgress, setSongProgress] = useState({});
  const [albumProgress, setAlbumProgress] = useState({});
  const [artistProgress, setArtistProgress] = useState({});

  function unlockMilestone(milestoneId) {
    setMilestones((previousMilestones) =>
      previousMilestones.map((milestone) =>
        milestone.id === milestoneId
          ? { ...milestone, unlocked: true }
          : milestone
      )
    );
  }

  function addExp(amount) {
    if (amount <= 0) return;
    setTotalExp((previousExp) => previousExp + amount);
  }

  function recordSongProgress({
    songId,
    songName,
    albumId,
    albumName,
    artistId,
    artistName,
    durationSeconds = 0
  }) {
    const baseExp = calculateSongExp(durationSeconds);
    const hasListenedBefore = Boolean(songProgress[songId]);
    const finalExp = hasListenedBefore ? baseExp : baseExp * 2;

    addExp(finalExp);

    setSongProgress((previousProgress) => ({
      ...previousProgress,
      [songId]: {
        id: songId,
        name: songName,
        artistId,
        artistName,
        albumId,
        albumName,
        playCount: (previousProgress[songId]?.playCount || 0) + 1,
        expEarned: (previousProgress[songId]?.expEarned || 0) + finalExp,
        firstListenedAt: previousProgress[songId]?.firstListenedAt || new Date().toISOString(),
        lastListenedAt: new Date().toISOString()
      }
    }));

    setAlbumProgress((previousProgress) => ({
      ...previousProgress,
      [albumId]: {
        id: albumId,
        name: albumName,
        artistId,
        artistName,
        playCount: (previousProgress[albumId]?.playCount || 0) + 1,
        expEarned: (previousProgress[albumId]?.expEarned || 0) + finalExp
      }
    }));

    setArtistProgress((previousProgress) => ({
      ...previousProgress,
      [artistId]: {
        id: artistId,
        name: artistName,
        songsListened: {
          ...(previousProgress[artistId]?.songsListened || {}),
          [songId]: true
        },
        expEarned: (previousProgress[artistId]?.expEarned || 0) + finalExp
      }
    }));

    if (!hasListenedBefore) {
      unlockMilestone("first-listen");
    }

    if (totalExp + finalExp >= 100) {
      unlockMilestone("hundred-exp");
    }

    return finalExp;
  }

  function resetProgression() {
    setTotalExp(0);
    setMilestones(starterMilestones);
    setSongProgress({});
    setAlbumProgress({});
    setArtistProgress({});
  }

  const level = calculateLevel(totalExp);
  const currentLevelExp = calculateCurrentLevelExp(totalExp);
  const expToNextLevel = BASE_EXP_TO_LEVEL;
  const unlockedMilestones = milestones.filter((milestone) => milestone.unlocked);

  const value = useMemo(
    () => ({
      totalExp,
      level,
      currentLevelExp,
      expToNextLevel,
      milestones,
      unlockedMilestones,
      songProgress,
      albumProgress,
      artistProgress,
      addExp,
      calculateSongExp,
      recordSongProgress,
      unlockMilestone,
      resetProgression
    }),
    [
      totalExp,
      level,
      currentLevelExp,
      expToNextLevel,
      milestones,
      unlockedMilestones,
      songProgress,
      albumProgress,
      artistProgress
    ]
  );

  return (
    <ProgressionContext.Provider value={value}>
      {children}
    </ProgressionContext.Provider>
  );
}

function useProgression() {
  const context = useContext(ProgressionContext);

  if (!context) {
    throw new Error("useProgression must be used inside a ProgressionProvider");
  }

  return context;
}

export { ProgressionProvider, useProgression };