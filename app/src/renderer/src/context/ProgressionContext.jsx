import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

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

function getFirstBilledArtistName(artistName = "") {
  return String(artistName)
    .split(/,| & | feat\.? | ft\.? | featuring /i)[0]
    .trim() || "Unknown Artist";
}

function getFirstBilledArtistId({ artistId, artistName }) {
  return artistId || getFirstBilledArtistName(artistName);
}

function calculateLevel(totalExp) {
  return Math.floor(totalExp / BASE_EXP_TO_LEVEL) + 1;
}

function calculateCurrentLevelExp(totalExp) {
  return totalExp % BASE_EXP_TO_LEVEL;
}

function calculateSongExp(durationSeconds) {
  const safeDurationSeconds = Number(durationSeconds) || 60;
  return Math.max(1, Math.floor(safeDurationSeconds / 60));
}

function ProgressionProvider({ children }) {
  const [totalExp, setTotalExp] = useState(0);
  const [milestones, setMilestones] = useState(starterMilestones);
  const [songProgress, setSongProgress] = useState({});
  const [albumProgress, setAlbumProgress] = useState({});
  const [artistProgress, setArtistProgress] = useState({});

  const [hasLoadedProgression, setHasLoadedProgression] = useState(false);
  const [progressionStorageError, setProgressionStorageError] = useState("");
  const skipInitialSaveRef = useRef(true);

  useEffect(() => {
    let ignoreRequest = false;

    async function loadSavedProgression() {
      try {
        const response = await fetch("http://127.0.0.1:5050/api/local-data/progression");
        const savedProgression = await response.json();

        if (!response.ok) {
          throw new Error(savedProgression.details || savedProgression.error || "Failed to load saved progression");
        }

        if (ignoreRequest) return;

        const savedSongProgress = savedProgression.songProgress || {};
        const derivedTotalExp = Object.values(savedSongProgress).reduce((total, song) => {
          return total + (Number(song.expEarned) || 0);
        }, 0);
        const savedTotalExp = Number(savedProgression.totalExp) || 0;

        setTotalExp(savedTotalExp > 0 ? savedTotalExp : derivedTotalExp);
        setSongProgress(savedSongProgress);
        setAlbumProgress(savedProgression.albumProgress || {});
        setArtistProgress(savedProgression.artistProgress || {});

        if (Array.isArray(savedProgression.milestones)) {
          setMilestones(savedProgression.milestones);
        } else if (Array.isArray(savedProgression.unlockedMilestones)) {
          setMilestones((previousMilestones) =>
            previousMilestones.map((milestone) => ({
              ...milestone,
              unlocked: savedProgression.unlockedMilestones.some((savedMilestone) => {
                if (typeof savedMilestone === "string") return savedMilestone === milestone.id;
                return savedMilestone?.id === milestone.id;
              })
            }))
          );
        }

        setProgressionStorageError("");
      } catch (err) {
        if (!ignoreRequest) {
          setProgressionStorageError(err.message);
        }
      } finally {
        if (!ignoreRequest) {
          setHasLoadedProgression(true);
        }
      }
    }

    loadSavedProgression();

    return () => {
      ignoreRequest = true;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedProgression) return;

    if (skipInitialSaveRef.current) {
      skipInitialSaveRef.current = false;
      return;
    }

    const saveTimeout = window.setTimeout(async () => {
      try {
        const progressionData = {
          totalExp,
          milestones,
          unlockedMilestones: milestones.filter((milestone) => milestone.unlocked),
          songProgress,
          albumProgress,
          artistProgress
        };

        const response = await fetch("http://127.0.0.1:5050/api/local-data/progression", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(progressionData)
        });

        const savedProgression = await response.json();

        if (!response.ok) {
          throw new Error(savedProgression.details || savedProgression.error || "Failed to save progression");
        }

        setProgressionStorageError("");
      } catch (err) {
        setProgressionStorageError(err.message);
      }
    }, 500);

    return () => window.clearTimeout(saveTimeout);
  }, [
    hasLoadedProgression,
    totalExp,
    milestones,
    songProgress,
    albumProgress,
    artistProgress
  ]);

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
    albumImageUrl,
    albumCover,
    coverImage,
    imageUrl,
    artistId,
    artistName,
    artistImageUrl,
    artistSpotifyUrl,
    durationSeconds = 0
  }) {
    if (!songId) return 0;

    const safeAlbumId = albumId || albumName || "unknown-album";
    const safeArtistName = artistName || "Unknown Artist";
    const firstBilledArtistName = getFirstBilledArtistName(safeArtistName);
    const firstBilledArtistId = getFirstBilledArtistId({ artistId, artistName: safeArtistName });
    const safeArtistId = firstBilledArtistId || "unknown-artist";
    const safeArtistImageUrl = artistImageUrl || "";
    const safeArtistSpotifyUrl = artistSpotifyUrl || "";
    const safeSongName = songName || "Unknown Track";
    const safeAlbumName = albumName || "Unknown Album";
    const safeAlbumImageUrl = albumImageUrl || albumCover || coverImage || imageUrl || "";
    const safeDurationSeconds = Number(durationSeconds) || 60;

    const baseExp = calculateSongExp(safeDurationSeconds);
    const hasListenedBefore = Boolean(songProgress[songId]);
    const finalExp = Math.max(1, hasListenedBefore ? baseExp : baseExp * 2);

    addExp(finalExp);

    setSongProgress((previousProgress) => ({
      ...previousProgress,
      [songId]: {
        id: songId,
        name: safeSongName,
        artistId: safeArtistId,
        artistName: safeArtistName,
        firstBilledArtistId: safeArtistId,
        firstBilledArtistName,
        albumId: safeAlbumId,
        albumName: safeAlbumName,
        albumImageUrl: previousProgress[songId]?.albumImageUrl || previousProgress[songId]?.coverImage || safeAlbumImageUrl || "",
        coverImage: previousProgress[songId]?.coverImage || previousProgress[songId]?.albumImageUrl || safeAlbumImageUrl || "",
        imageUrl: previousProgress[songId]?.imageUrl || previousProgress[songId]?.albumImageUrl || safeAlbumImageUrl || "",
        playCount: (previousProgress[songId]?.playCount || 0) + 1,
        expEarned: (previousProgress[songId]?.expEarned || 0) + finalExp,
        firstListenedAt: previousProgress[songId]?.firstListenedAt || new Date().toISOString(),
        lastListenedAt: new Date().toISOString()
      }
    }));

    setAlbumProgress((previousProgress) => {
      const existingAlbumProgress = previousProgress[safeAlbumId] || {};
      const existingAlbumImage = existingAlbumProgress.albumImageUrl ||
        existingAlbumProgress.coverImage ||
        existingAlbumProgress.imageUrl ||
        "";
      const resolvedAlbumImageUrl = existingAlbumImage || safeAlbumImageUrl;

      return {
        ...previousProgress,
        [safeAlbumId]: {
          ...existingAlbumProgress,
          id: existingAlbumProgress.id || safeAlbumId,
          name: existingAlbumProgress.name || safeAlbumName,
          artistId: existingAlbumProgress.artistId || safeArtistId,
          artistName: existingAlbumProgress.artistName || safeArtistName,
          firstBilledArtistId: existingAlbumProgress.firstBilledArtistId || safeArtistId,
          firstBilledArtistName: existingAlbumProgress.firstBilledArtistName || firstBilledArtistName,
          albumImageUrl: resolvedAlbumImageUrl,
          coverImage: existingAlbumProgress.coverImage || resolvedAlbumImageUrl,
          imageUrl: existingAlbumProgress.imageUrl || resolvedAlbumImageUrl,
          playCount: (existingAlbumProgress.playCount || 0) + 1,
          expEarned: (existingAlbumProgress.expEarned || 0) + finalExp
        }
      };
    });

    setArtistProgress((previousProgress) => ({
      ...previousProgress,
      [safeArtistId]: {
        id: safeArtistId,
        name: safeArtistName,
        firstBilledArtistName,
        artistImageUrl: safeArtistImageUrl || previousProgress[safeArtistId]?.artistImageUrl || "",
        imageUrl: safeArtistImageUrl || previousProgress[safeArtistId]?.imageUrl || "",
        spotifyUrl: safeArtistSpotifyUrl || previousProgress[safeArtistId]?.spotifyUrl || "",
        songsListened: {
          ...(previousProgress[safeArtistId]?.songsListened || {}),
          [songId]: true
        },
        expEarned: (previousProgress[safeArtistId]?.expEarned || 0) + finalExp,
        firstListenedAt: previousProgress[safeArtistId]?.firstListenedAt || new Date().toISOString(),
        lastListenedAt: new Date().toISOString()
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

  function recordCompletedTrack(track) {
    if (!track) return 0;

    return recordSongProgress({
      songId: track.id || track.uri,
      songName: track.title || track.name,
      albumId: track.albumId,
      albumName: track.album || track.albumName,
      albumImageUrl: track.albumImageUrl || track.albumCover || track.coverImage || track.imageUrl || "",
      albumCover: track.albumCover || track.coverImage || track.albumImageUrl || track.imageUrl || "",
      coverImage: track.coverImage || track.albumCover || track.albumImageUrl || track.imageUrl || "",
      imageUrl: track.albumImageUrl || track.albumCover || track.coverImage || track.imageUrl || "",
      artistId: track.firstBilledArtistId || track.primaryArtistId || track.artistId,
      artistName: track.firstBilledArtistName || track.primaryArtistName || track.artist || track.artistName,
      artistImageUrl: track.artistImageUrl || track.artistImages?.[0]?.url || "",
      artistSpotifyUrl: track.artistSpotifyUrl || track.spotifyUrl || "",
      durationSeconds: Number(track.durationSeconds) || Math.round((Number(track.durationMs) || 0) / 1000) || 60
    });
  }

  function resetProgression() {
    setTotalExp(0);
    setMilestones(starterMilestones);
    setSongProgress({});
    setAlbumProgress({});
    setArtistProgress({});
  }

  const level = calculateLevel(totalExp);
  const currentExp = calculateCurrentLevelExp(totalExp);
  const expToNextLevel = BASE_EXP_TO_LEVEL;
  const unlockedMilestones = milestones.filter((milestone) => milestone.unlocked);

  const value = useMemo(
    () => ({
      totalExp,
      level,
      currentExp,
      expToNextLevel,
      milestones,
      unlockedMilestones,
      songProgress,
      albumProgress,
      artistProgress,
      hasLoadedProgression,
      progressionStorageError,
      addExp,
      calculateSongExp,
      recordSongProgress,
      recordCompletedTrack,
      unlockMilestone,
      resetProgression
    }),
    [
      totalExp,
      level,
      currentExp,
      expToNextLevel,
      milestones,
      unlockedMilestones,
      songProgress,
      albumProgress,
      artistProgress,
      hasLoadedProgression,
      progressionStorageError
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