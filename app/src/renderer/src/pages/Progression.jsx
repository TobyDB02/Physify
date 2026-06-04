import ExpBar from "../components/Progression/ExpBar";
import MilestoneCard from "../components/Progression/MilestoneCard";
import LevelBadge from "../components/Progression/LevelBadge";
import ArtistProgressCard from "../components/Progression/ArtistProgressCard";
import DiscographyProgressionGrid from "../components/Progression/DiscographyProgressionGrid";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProgression } from "../context/ProgressionContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import "../styles/progression.css";

function getFirstBilledArtistName(artistName = "") {
  return String(artistName)
    .split(/,| & | feat\.? | ft\.? | featuring /i)[0]
    .trim() || "Unknown Artist";
}

function getFirstBilledArtistId(song = {}) {
  return song.firstBilledArtistId || song.primaryArtistId || song.artistId || getFirstBilledArtistName(song.artistName || song.artist);
}

function getFirstBilledArtistFromSong(song = {}) {
  const firstBilledArtistName = song.firstBilledArtistName || song.primaryArtistName || getFirstBilledArtistName(song.artistName || song.artist);

  return {
    id: getFirstBilledArtistId(song),
    name: firstBilledArtistName
  };
}

function getArtistImageUrlFromCache(cachedDiscography = {}) {
  return cachedDiscography?.artistImageUrl ||
    cachedDiscography?.imageUrl ||
    cachedDiscography?.artistImage ||
    cachedDiscography?.images?.[0]?.url ||
    cachedDiscography?.images?.[1]?.url ||
    "";
}


function getCurrentTrackArtist(currentTrack = {}) {
  const artistName = currentTrack.firstBilledArtistName ||
    currentTrack.primaryArtistName ||
    getFirstBilledArtistName(currentTrack.artist || currentTrack.artistName);

  const artistId = currentTrack.firstBilledArtistId ||
    currentTrack.primaryArtistId ||
    currentTrack.artistId ||
    artistName;

  return {
    id: artistId,
    name: artistName
  };
}

function normaliseArtistNameForMatching(name = "") {
  return String(name)
    .toLowerCase()
    .replace(/\$/g, "s")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}


function getSpotifyArtistImageUrl(spotifyArtist = {}) {
  return spotifyArtist?.imageUrl ||
    spotifyArtist?.artistImageUrl ||
    spotifyArtist?.images?.[0]?.url ||
    spotifyArtist?.images?.[1]?.url ||
    "";
}

async function saveArtistImageToLocalCache({ artistId, artistName, artistImageUrl, spotifyUrl }) {
  if (!artistImageUrl || (!artistId && !artistName)) return null;

  const response = await fetch("http://127.0.0.1:5050/api/local-data/artist-discography-cache/artist-image", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      artistId,
      artistName,
      artistImageUrl,
      imageUrl: artistImageUrl,
      spotifyUrl
    })
  });

  const savedCache = await response.json();

  if (!response.ok) {
    throw new Error(savedCache.details || savedCache.error || "Failed to save artist image metadata");
  }

  return savedCache;
}

function hasFullDiscographyData(cachedArtist = {}) {
  return Boolean(
    cachedArtist?.cachedAt &&
    Array.isArray(cachedArtist?.releases) &&
    Number.isFinite(Number(cachedArtist?.totalAlbums)) &&
    Number.isFinite(Number(cachedArtist?.totalSongs ?? cachedArtist?.totalTracks))
  );
}

function isArtistCacheFresh(cachedArtist = {}, maxAgeMs = 24 * 60 * 60 * 1000) {
  if (!hasFullDiscographyData(cachedArtist)) return false;

  const lastUpdated = new Date(cachedArtist.cachedAt).getTime();

  if (!Number.isFinite(lastUpdated)) return false;

  return Date.now() - lastUpdated < maxAgeMs;
}


function getArtistCacheEntry(cache = {}, artistId = "", artistName = "") {
  const normalisedArtistName = normaliseArtistNameForMatching(artistName);

  return cache[artistId] ||
    cache[artistName] ||
    Object.values(cache).find((cacheEntry) => {
      return cacheEntry?.artistId === artistId ||
        cacheEntry?.artistName === artistName ||
        normaliseArtistNameForMatching(cacheEntry?.artistName) === normalisedArtistName;
    }) ||
    null;
}

// --- Full Discography Usage Limiting Helpers ---
const FULL_DISCOGRAPHY_DAILY_LIMIT = 3;
const FULL_DISCOGRAPHY_USAGE_KEY = "physifyFullDiscographyDailyUsage";

function getTodayUsageKey() {
  return new Date().toISOString().slice(0, 10);
}

function getStoredFullDiscographyUsage() {
  try {
    const storedUsage = JSON.parse(window.localStorage.getItem(FULL_DISCOGRAPHY_USAGE_KEY) || "null");

    if (storedUsage?.date === getTodayUsageKey() && Array.isArray(storedUsage.artistKeys)) {
      return storedUsage;
    }
  } catch {
    // If localStorage is unavailable or corrupted, fall back to a clean daily usage state.
  }

  return {
    date: getTodayUsageKey(),
    artistKeys: []
  };
}

function saveFullDiscographyUsage(nextUsage) {
  try {
    window.localStorage.setItem(FULL_DISCOGRAPHY_USAGE_KEY, JSON.stringify(nextUsage));
  } catch {
    // Keep the page usable if localStorage is unavailable.
  }
}

function Progression() {
  const progression = useProgression();
  const { currentTrack } = usePlayer();
  const navigate = useNavigate();
  const [artistDiscography, setArtistDiscography] = useState(null);
  const [artistDiscographyError, setArtistDiscographyError] = useState("");
  const [isLoadingArtistDiscography, setIsLoadingArtistDiscography] = useState(false);
  const [fullDiscographyUsage, setFullDiscographyUsage] = useState(getStoredFullDiscographyUsage);
  const [artistDiscographyCache, setArtistDiscographyCache] = useState({});
  const [artistImageLookup, setArtistImageLookup] = useState({});
  const loadingDiscographyKeyRef = useRef("");
  const failedDiscographyRequestsRef = useRef({});
  const [manualSelectedArtist, setManualSelectedArtist] = useState(null);
  const [isConfirmingDiscographySync, setIsConfirmingDiscographySync] = useState(false);
  const [showSyncedArtistsOnly, setShowSyncedArtistsOnly] = useState(false);

  const {
    milestones = [],
    unlockedMilestones = [],
    songProgress = {},
    albumProgress = {},
    artistProgress = {},
    resetProgression
  } = progression;

  useEffect(() => {
    let ignoreRequest = false;

    async function loadArtistDiscographyCache() {
      try {
        const response = await fetch("http://127.0.0.1:5050/api/local-data/artist-discography-cache");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.details || data.error || "Failed to load artist discography cache");
        }

        if (!ignoreRequest) {
          setArtistDiscographyCache(data || {});
        }
      } catch {
        // Keep already-loaded artist images instead of clearing the UI cache.
      }
    }

    loadArtistDiscographyCache();

    return () => {
      ignoreRequest = true;
    };
  }, [songProgress, albumProgress]);

  const totalExp = Number(progression.totalExp ?? 0);
  const expToNextLevel = Number(progression.expToNextLevel ?? 100);
  const level = Number(progression.level ?? 1);
  const currentExp = Number(progression.currentExp ?? totalExp % expToNextLevel);

  const songsTracked = Object.keys(songProgress).length;
  const albumsTracked = Object.keys(albumProgress).length;
  const artistsTracked = Object.keys(artistProgress).length;
  const unlockedMilestoneCount = unlockedMilestones.length;
  const totalMilestoneCount = milestones.length;

  const realAlbums = Object.values(albumProgress || {});
  const realSongs = Object.values(songProgress || {});

  const firstBilledArtistCounts = realSongs.reduce((artistCounts, song) => {
    const firstBilledArtist = getFirstBilledArtistFromSong(song);
    const existingArtist = artistCounts[firstBilledArtist.id] || {
      id: firstBilledArtist.id,
      name: firstBilledArtist.name,
      songsListened: {},
      playCount: 0
    };

    existingArtist.songsListened[song.id] = true;
    existingArtist.playCount += Number(song.playCount) || 0;
    artistCounts[firstBilledArtist.id] = existingArtist;

    return artistCounts;
  }, {});

  const currentTrackArtist = getCurrentTrackArtist(currentTrack);
  const hasCurrentTrackArtist = Boolean(
    currentTrackArtist.name &&
    currentTrackArtist.name !== "Unknown Artist" &&
    currentTrackArtist.name !== "No track playing"
  );

  const currentFirstBilledArtist = hasCurrentTrackArtist
    ? Object.values(firstBilledArtistCounts).find((artist) => {
      return artist.id === currentTrackArtist.id || artist.name === currentTrackArtist.name;
    }) || currentTrackArtist
    : null;

  const selectedFirstBilledArtist = manualSelectedArtist || currentFirstBilledArtist || Object.values(firstBilledArtistCounts)
    .sort((firstArtist, secondArtist) => {
      const firstSongCount = Object.keys(firstArtist.songsListened || {}).length;
      const secondSongCount = Object.keys(secondArtist.songsListened || {}).length;

      if (secondSongCount !== firstSongCount) return secondSongCount - firstSongCount;
      return (secondArtist.playCount || 0) - (firstArtist.playCount || 0);
    })[0] || null;

  const selectedArtistName = selectedFirstBilledArtist?.name || "No artist tracked yet";
  const selectedArtistId = selectedFirstBilledArtist?.id || selectedArtistName;
  const selectedArtistProgress = artistProgress[selectedArtistId] || artistProgress[selectedArtistName] || selectedFirstBilledArtist;

  const selectedArtistSongs = realSongs.filter((song) => {
    const firstBilledArtist = getFirstBilledArtistFromSong(song);
    return firstBilledArtist.id === selectedArtistId || firstBilledArtist.name === selectedArtistName;
  });

  const selectedArtistAlbums = realAlbums.filter((album) => {
    return selectedArtistSongs.some((song) => {
      return song.albumId === album.id || song.albumName === album.name;
    });
  });

  const selectedArtistAlbumIds = new Set(selectedArtistAlbums.map((album) => album.id || album.name));
  selectedArtistSongs.forEach((song) => {
    selectedArtistAlbumIds.add(song.albumId || song.albumName || "Unknown Album");
  });

  const selectedArtistTotalAlbums = selectedArtistAlbumIds.size;
  const selectedArtistTotalSongs = selectedArtistSongs.length;
  const selectedArtistListenedSongs = selectedArtistSongs.filter((song) => Number(song.playCount) > 0).length;

  useEffect(() => {
    const artistCandidates = [
      ...(hasCurrentTrackArtist ? [currentTrackArtist] : []),
      ...Object.values(firstBilledArtistCounts)
    ];

    const artistsToLoad = artistCandidates.filter((artist) => {
      if (!artist?.name) return false;
      if (artistImageLookup[artist.id] || artistImageLookup[artist.name]) return false;

      const cachedDiscography = artistDiscographyCache[artist.id] ||
        artistDiscographyCache[artist.name] ||
        Object.values(artistDiscographyCache).find((cacheEntry) => {
          return cacheEntry?.artistId === artist.id || cacheEntry?.artistName === artist.name;
        });

      return !getArtistImageUrlFromCache(cachedDiscography);
    }).slice(0, 6);

    if (artistsToLoad.length === 0) return;

    let ignoreRequest = false;

    async function loadMissingArtistImages() {
      const nextImages = {};

      await Promise.all(artistsToLoad.map(async (artist) => {
        try {
          const query = new URLSearchParams({
            q: artist.name,
            type: "artist",
            limit: "1"
          });

          const response = await fetch(`http://127.0.0.1:5050/api/search?${query.toString()}`);
          const data = await response.json();

          if (!response.ok) return;

          const artistResults = data.artists?.items || data.results?.artists?.items || data.artists || data.results?.artists || [];
          const artistList = Array.isArray(artistResults) ? artistResults : [];
          const normalisedTargetName = normaliseArtistNameForMatching(artist.name);
          const matchedArtist = artistList.find((spotifyArtist) => {
            return normaliseArtistNameForMatching(spotifyArtist?.name) === normalisedTargetName;
          });
          const imageUrl = getSpotifyArtistImageUrl(matchedArtist);

          if (imageUrl) {
            const resolvedArtistId = matchedArtist?.id || artist.id || artist.name;
            const resolvedArtistName = matchedArtist?.name || artist.name;
            const spotifyUrl = matchedArtist?.external_urls?.spotify || matchedArtist?.spotifyUrl || null;

            nextImages[artist.id] = imageUrl;
            nextImages[artist.name] = imageUrl;
            nextImages[resolvedArtistId] = imageUrl;
            nextImages[resolvedArtistName] = imageUrl;

            const savedCache = await saveArtistImageToLocalCache({
              artistId: resolvedArtistId,
              artistName: resolvedArtistName,
              artistImageUrl: imageUrl,
              spotifyUrl
            });

            if (savedCache && !ignoreRequest) {
              setArtistDiscographyCache((previousCache) => ({
                ...previousCache,
                ...(savedCache || {})
              }));
            }
          }
        } catch {
          // Artist image saving is optional. Keep progression usable if lookup fails.
        }
      }));

      if (!ignoreRequest && Object.keys(nextImages).length > 0) {
        setArtistImageLookup((previousImages) => ({
          ...previousImages,
          ...nextImages
        }));
      }
    }

    loadMissingArtistImages();

    return () => {
      ignoreRequest = true;
    };
  }, [artistDiscographyCache, artistImageLookup, firstBilledArtistCounts, currentTrackArtist, hasCurrentTrackArtist]);

  const artistProgressTiles = Object.values(firstBilledArtistCounts).map((artist) => {
    const artistSongs = realSongs.filter((song) => {
      const firstBilledArtist = getFirstBilledArtistFromSong(song);
      return firstBilledArtist.id === artist.id || firstBilledArtist.name === artist.name;
    });

    const artistAlbums = realAlbums.filter((album) => {
      return artistSongs.some((song) => song.albumId === album.id || song.albumName === album.name);
    });

    const artistAlbumIds = new Set(artistAlbums.map((album) => album.id || album.name));
    artistSongs.forEach((song) => {
      artistAlbumIds.add(song.albumId || song.albumName || "Unknown Album");
    });

    const cachedDiscography = getArtistCacheEntry(artistDiscographyCache, artist.id, artist.name);
    const hasSyncedDiscography = hasFullDiscographyData(cachedDiscography);

    const totalAlbums = hasSyncedDiscography
      ? Number(cachedDiscography?.totalAlbums) || 0
      : 0;
    const totalSongs = hasSyncedDiscography
      ? Number(cachedDiscography?.totalSongs ?? cachedDiscography?.totalTracks) || 0
      : 0;
    const listenedAlbums = artistAlbumIds.size;
    const listenedSongs = artistSongs.filter((song) => Number(song.playCount) > 0).length;
    const albumPercentage = totalAlbums > 0 ? Math.round((listenedAlbums / totalAlbums) * 100) : 0;
    const songPercentage = totalSongs > 0 ? Math.round((listenedSongs / totalSongs) * 100) : 0;
    const cachedImage = getArtistImageUrlFromCache(cachedDiscography);
    const imageUrl = cachedImage ||
      artistImageLookup[artist.id] ||
      artistImageLookup[artist.name] ||
      artistProgress[artist.id]?.artistImageUrl ||
      artistProgress[artist.id]?.imageUrl ||
      artistProgress[artist.name]?.artistImageUrl ||
      artistProgress[artist.name]?.imageUrl ||
      "";

    return {
      id: artist.id,
      name: artist.name,
      imageUrl,
      songsListened: artist.songsListened || {},
      playCount: artist.playCount || 0,
      totalAlbums,
      totalSongs,
      listenedAlbums: hasSyncedDiscography ? listenedAlbums : 0,
      listenedSongs: hasSyncedDiscography ? listenedSongs : 0,
      albumPercentage: hasSyncedDiscography ? Math.min(albumPercentage, 100) : 0,
      songPercentage: hasSyncedDiscography ? Math.min(songPercentage, 100) : 0,
      hasSyncedDiscography
    };
  }).sort((firstArtist, secondArtist) => {
    const firstIsCurrent = firstArtist.id === selectedArtistId || firstArtist.name === selectedArtistName;
    const secondIsCurrent = secondArtist.id === selectedArtistId || secondArtist.name === selectedArtistName;

    if (firstIsCurrent && !secondIsCurrent) return -1;
    if (!firstIsCurrent && secondIsCurrent) return 1;
    if (secondArtist.listenedSongs !== firstArtist.listenedSongs) {
      return secondArtist.listenedSongs - firstArtist.listenedSongs;
    }

    return firstArtist.name.localeCompare(secondArtist.name);
  });

  const visibleArtistProgressTiles = showSyncedArtistsOnly
    ? artistProgressTiles.filter((artist) => artist.hasSyncedDiscography)
    : artistProgressTiles;

  const selectedStoredDiscography = getArtistCacheEntry(artistDiscographyCache, selectedArtistId, selectedArtistName);
  const selectedCachedDiscography = artistDiscography || selectedStoredDiscography;

  const selectedArtistTile = artistProgressTiles.find((artist) => {
    return artist.id === selectedArtistId || artist.name === selectedArtistName;
  });

  const selectedArtistImageUrl = getArtistImageUrlFromCache(selectedCachedDiscography) ||
    selectedFirstBilledArtist?.imageUrl ||
    artistImageLookup[selectedArtistId] ||
    artistImageLookup[selectedArtistName] ||
    selectedArtistTile?.imageUrl ||
    selectedArtistProgress?.artistImageUrl ||
    selectedArtistProgress?.imageUrl ||
    "";

  const selectedArtist = useMemo(() => ({
    id: selectedArtistId,
    name: selectedArtistName,
    imageUrl: selectedArtistImageUrl,
    genres: selectedFirstBilledArtist ? ["first-billed artist", "tracked listening"] : ["listen to songs to build progress"],
    totalReleases: selectedCachedDiscography?.totalAlbums || selectedArtistTotalAlbums,
    completedReleases: selectedArtistAlbums.filter((album) => Number(album.playCount) > 0).length,
    totalTracks: selectedCachedDiscography?.totalSongs || selectedArtistTotalSongs,
    listenedTracks: selectedArtistListenedSongs
  }), [
    selectedCachedDiscography,
    selectedArtistId,
    selectedArtistName,
    selectedArtistProgress,
    selectedArtistImageUrl,
    selectedFirstBilledArtist,
    selectedArtistTotalAlbums,
    selectedArtistAlbums,
    selectedArtistTotalSongs,
    selectedArtistListenedSongs
  ]);

  const selectedArtistCacheKey = `${selectedArtist.id || ""}:${selectedArtist.name || ""}`;
  const hasManualSelectedArtist = Boolean(manualSelectedArtist?.id || manualSelectedArtist?.name);
  function handleTrackedArtistSelect(artist) {
    setManualSelectedArtist({
      id: artist.id,
      name: artist.name,
      imageUrl: artist.imageUrl || "",
      songsListened: artist.songsListened || {},
      playCount: artist.playCount || artist.listenedSongs || 0
    });
  }

  function handleShowSyncedArtistsOnlyToggle() {
    setShowSyncedArtistsOnly((currentValue) => {
      const nextValue = !currentValue;

      if (nextValue) {
        const currentlySelectedArtist = artistProgressTiles.find((artist) => {
          return artist.id === selectedArtistId || artist.name === selectedArtistName;
        });

        if (currentlySelectedArtist && !currentlySelectedArtist.hasSyncedDiscography) {
          const firstSyncedArtist = artistProgressTiles.find((artist) => artist.hasSyncedDiscography);

          if (firstSyncedArtist) {
            setManualSelectedArtist({
              id: firstSyncedArtist.id,
              name: firstSyncedArtist.name,
              imageUrl: firstSyncedArtist.imageUrl || "",
              songsListened: firstSyncedArtist.songsListened || {},
              playCount: firstSyncedArtist.playCount || firstSyncedArtist.listenedSongs || 0
            });
          } else {
            setManualSelectedArtist(null);
          }
        }
      }

      return nextValue;
    });
  }

  function handleTrackPlayedArtist() {
    setManualSelectedArtist(null);
  }
  const fullDiscographyLoadsRemaining = Math.max(
    FULL_DISCOGRAPHY_DAILY_LIMIT - fullDiscographyUsage.artistKeys.length,
    0
  );
  const hasSelectedSpotifyDiscography = hasFullDiscographyData(selectedCachedDiscography);
  const canSyncSelectedArtistDiscography = fullDiscographyLoadsRemaining > 0;
  const loadFullDiscographyLabel = `Sync Discography (${fullDiscographyLoadsRemaining})`;

  useEffect(() => {
    if (!selectedArtist?.id || selectedArtist.id === "No artist tracked yet") {
      setArtistDiscography(null);
      setArtistDiscographyError("");
      loadingDiscographyKeyRef.current = "";
      return;
    }

    const cachedArtist = getArtistCacheEntry(artistDiscographyCache, selectedArtist.id, selectedArtist.name);

    if (hasFullDiscographyData(cachedArtist)) {
      setArtistDiscography(cachedArtist);
      setArtistDiscographyError("");
      return;
    }

    setArtistDiscography(null);
  }, [selectedArtistCacheKey, artistDiscographyCache]);

  useEffect(() => {
    setIsConfirmingDiscographySync(false);
  }, [selectedArtistCacheKey]);

  async function handleLoadFullDiscography({ forceRefresh = false } = {}) {
    if (!selectedArtist?.id || selectedArtist.id === "No artist tracked yet") return;

    const latestUsage = getStoredFullDiscographyUsage();
    const loadsRemaining = Math.max(FULL_DISCOGRAPHY_DAILY_LIMIT - latestUsage.artistKeys.length, 0);

    if (loadsRemaining <= 0) {
      setArtistDiscographyError("You have used all 3 full discography loads for today.");
      setFullDiscographyUsage(latestUsage);
      setIsConfirmingDiscographySync(false);
      return;
    }

    const failedUntil = failedDiscographyRequestsRef.current[selectedArtistCacheKey] || 0;

    if (Date.now() < failedUntil) {
      const secondsRemaining = Math.ceil((failedUntil - Date.now()) / 1000);
      setArtistDiscographyError(`Please wait ${secondsRemaining} seconds before trying again.`);
      return;
    }

    if (loadingDiscographyKeyRef.current === selectedArtistCacheKey) return;

    loadingDiscographyKeyRef.current = selectedArtistCacheKey;
    setIsLoadingArtistDiscography(true);
    setArtistDiscographyError("");

    try {
      const response = await fetch(
        `http://127.0.0.1:5050/api/artists/${encodeURIComponent(selectedArtist.id)}/discography?includeTracks=false&forceRefresh=${forceRefresh ? "true" : "false"}`
      );
      const data = await response.json();

      if (!response.ok) {
        const retryAfterSeconds = Number(data.retryAfterSeconds) || 60;
        failedDiscographyRequestsRef.current[selectedArtistCacheKey] = Date.now() + retryAfterSeconds * 1000;
        throw new Error(data.details || data.error || "Failed to load artist discography");
      }

      const nextUsage = {
        date: getTodayUsageKey(),
        artistKeys: [
          ...latestUsage.artistKeys,
          `${selectedArtistCacheKey}:sync:${Date.now()}`
        ]
      };
      saveFullDiscographyUsage(nextUsage);
      setFullDiscographyUsage(nextUsage);

      setArtistDiscography(data);
      setArtistDiscographyCache((previousCache) => {
        const previousSelectedArtist = getArtistCacheEntry(previousCache, selectedArtist.id, selectedArtist.name);
        const mergedData = {
          ...previousSelectedArtist,
          ...data,
          artistImageUrl: data.artistImageUrl || previousSelectedArtist?.artistImageUrl || previousSelectedArtist?.imageUrl || "",
          imageUrl: data.imageUrl || data.artistImageUrl || previousSelectedArtist?.imageUrl || previousSelectedArtist?.artistImageUrl || ""
        };

        return {
          ...previousCache,
          [selectedArtist.id]: mergedData,
          [selectedArtist.name]: mergedData,
          ...(data.artistId ? { [data.artistId]: mergedData } : {}),
          ...(data.artistName ? { [data.artistName]: mergedData } : {})
        };
      });
      setIsConfirmingDiscographySync(false);
    } catch (err) {
      setArtistDiscographyError(err.message);
    } finally {
      setIsLoadingArtistDiscography(false);
      loadingDiscographyKeyRef.current = "";
    }
  }

  function handleSyncDiscographyRequest() {
    const latestUsage = getStoredFullDiscographyUsage();
    const loadsRemaining = Math.max(FULL_DISCOGRAPHY_DAILY_LIMIT - latestUsage.artistKeys.length, 0);

    if (isConfirmingDiscographySync) {
      setIsConfirmingDiscographySync(false);
      return;
    }

    if (loadsRemaining <= 0) {
      setArtistDiscographyError("You have used all 3 full discography loads for today.");
      setFullDiscographyUsage(latestUsage);
      setIsConfirmingDiscographySync(false);
      return;
    }

    setArtistDiscographyError("");
    setFullDiscographyUsage(latestUsage);
    setIsConfirmingDiscographySync(true);
  }

  function handleConfirmDiscographySync() {
    handleLoadFullDiscography({ forceRefresh: true });
  }

  function handleCancelDiscographySync() {
    setIsConfirmingDiscographySync(false);
  }

  const spotifyReleases = selectedCachedDiscography?.releases || [];
  const hasSpotifyDiscography = spotifyReleases.length > 0;

  const realReleases = (hasSpotifyDiscography ? spotifyReleases : selectedArtistAlbums).map((album) => {
    const albumId = album.id || album.albumId;
    const albumName = album.name || album.title;
    const albumSongs = selectedArtistSongs.filter((song) => {
      return song.albumId === albumId || song.albumName === albumName;
    });
    const totalTracks = Number(album.totalTracks) || albumSongs.length || 0;
    const listenedTracks = albumSongs.filter((song) => Number(song.playCount) > 0).length;
    const progress = totalTracks > 0
      ? Math.round((listenedTracks / totalTracks) * 100)
      : Number(album.playCount) > 0 ? 100 : 0;

    return {
      id: albumId,
      albumId,
      name: albumName,
      artistId: selectedArtistId,
      artistName: selectedArtistName,
      firstBilledArtistId: selectedArtistId,
      firstBilledArtistName: selectedArtistName,
      releaseYear: album.releaseYear || album.releaseDate?.slice?.(0, 4) || "Tracked",
      type: album.type || "Album",
      imageUrl: album.imageUrl || album.coverImage || "",
      totalTracks,
      listenedTracks,
      progress
    };
  });


  function handleReleaseSelect(release) {
    const albumId = release.id || release.albumId;

    if (!albumId) return;

    navigate(`/albums/${encodeURIComponent(albumId)}`);
  }

  return (
    <main className="page progression-page">
      <section className="page-header">
        <p className="eyebrow-text">EXP and milestones</p>
        <h1>Progression</h1>
      </section>

      <section className="progression-section">
        <div className="progression-section-header">
          <div>
            <h2>EXP Bar</h2>
          </div>

          <div className="progression-actions">
            <button className="secondary-button" type="button" onClick={resetProgression}>
              Reset EXP
            </button>
          </div>
        </div>

        <ExpBar
          level={level}
          currentExp={Number(currentExp)}
          maxExp={Number(expToNextLevel)}
        />
      </section>

      <section className="progression-section">
        <div className="progression-section-header">
          <div>
            <div className="tracked-artist-heading-row">
              <p className="eyebrow-text">Tracked Artist</p>
              <button
                className="text-button tracked-artist-reset-button"
                type="button"
                onClick={handleTrackPlayedArtist}
                disabled={!hasManualSelectedArtist}
              >
                Track Played
              </button>
            </div>
            <h2>{selectedArtist.name}</h2>
          </div>

          <div className="progression-actions">
            <span className="progression-limit-note">
              {fullDiscographyLoadsRemaining} full discography loads remaining today.
            </span>
          </div>
        </div>

        {hasSelectedSpotifyDiscography ? (
          <ArtistProgressCard
            artist={selectedArtist}
            onViewDiscography={canSyncSelectedArtistDiscography ? handleSyncDiscographyRequest : undefined}
            viewDiscographyLabel={loadFullDiscographyLabel}
          />
        ) : (
          <div className="progression-discography-loader-panel">
            <div className="progression-discography-loader-panel__artist">
              {selectedArtist.imageUrl ? (
                <img
                  className="progression-discography-loader-panel__image"
                  src={selectedArtist.imageUrl}
                  alt={`${selectedArtist.name} artist artwork`}
                />
              ) : (
                <div className="progression-discography-loader-panel__placeholder" aria-hidden="true">
                  ♪
                </div>
              )}

              <div>
                <p className="eyebrow-text">Tracked Artist</p>
                <h3>{selectedArtist.name}</h3>
              </div>
            </div>

            <button
              className="secondary-button progression-discography-loader-panel__button"
              type="button"
              onClick={handleSyncDiscographyRequest}
              disabled={
                isLoadingArtistDiscography ||
                !selectedArtist?.id ||
                selectedArtist.id === "No artist tracked yet" ||
                !canSyncSelectedArtistDiscography
              }
            >
              {isLoadingArtistDiscography ? "Syncing discography..." : loadFullDiscographyLabel}
            </button>
          </div>
        )}


        {isConfirmingDiscographySync && (
          <div className="discography-sync-confirmation" aria-label="Confirm discography sync">
            <span>Confirm sync? This uses 1 discography load.</span>
            <button
              className="discography-sync-confirmation__button discography-sync-confirmation__button--confirm"
              type="button"
              onClick={handleConfirmDiscographySync}
              disabled={isLoadingArtistDiscography}
              aria-label="Confirm discography sync"
              title="Confirm sync"
            >
              ✓
            </button>
            <button
              className="discography-sync-confirmation__button discography-sync-confirmation__button--cancel"
              type="button"
              onClick={handleCancelDiscographySync}
              disabled={isLoadingArtistDiscography}
              aria-label="Cancel discography sync"
              title="Cancel sync"
            >
              ✕
            </button>
          </div>
        )}

        {artistDiscographyError && (
          <p className="progression-error-message">{artistDiscographyError}</p>
        )}
      </section>

      <section className="progression-section">
        <div className="progression-section-header">
          <div className="artist-library-heading">
            <div>
              <p className="eyebrow-text">Artist library</p>
              <h2>Tracked Artists</h2>
            </div>

            <button
              className={`secondary-button artist-library-toggle${showSyncedArtistsOnly ? " artist-library-toggle--active" : ""}`}
              type="button"
              onClick={handleShowSyncedArtistsOnlyToggle}
              aria-pressed={showSyncedArtistsOnly}
            >
              Show synced only
            </button>
          </div>
        </div>

        <div className="artist-scroll-pane" aria-label="Tracked artist progress list">
          {visibleArtistProgressTiles.length > 0 ? (
            visibleArtistProgressTiles.map((artist) => (
              <button
                className={`artist-progress-tile${artist.imageUrl ? " artist-progress-tile--has-image" : ""}${artist.id === selectedArtistId || artist.name === selectedArtistName ? " artist-progress-tile--selected" : ""}${!artist.hasSyncedDiscography ? " artist-progress-tile--unsynced" : ""}`}
                key={artist.id}
                type="button"
                onClick={() => handleTrackedArtistSelect(artist)}
                style={artist.imageUrl ? { backgroundImage: `url(${artist.imageUrl})` } : undefined}
                aria-label={artist.hasSyncedDiscography
                  ? `${artist.name}: ${artist.albumPercentage}% albums listened, ${artist.songPercentage}% songs listened`
                  : `${artist.name}: discography not synced`}
              >
                {!artist.imageUrl && (
                  <div className="artist-progress-tile-placeholder" aria-hidden="true">♪</div>
                )}

                {!artist.hasSyncedDiscography && (
                  <div className="artist-progress-tile-sync-banner">Not synced</div>
                )}

                <div className="artist-progress-tile-overlay">
                  <h3>{artist.name}</h3>
                  {artist.hasSyncedDiscography ? (
                    <>
                      <p>{artist.albumPercentage}% albums listened</p>
                      <p>{artist.songPercentage}% songs listened</p>
                      <span>{artist.listenedAlbums} / {artist.totalAlbums} albums</span>
                      <span>{artist.listenedSongs} / {artist.totalSongs} songs</span>
                    </>
                  ) : (
                    <p className="artist-progress-tile-unsynced-text">Sync discography to show progress</p>
                  )}
                </div>
              </button>
            ))
          ) : (
            <p className="artist-scroll-empty">
              {showSyncedArtistsOnly ? "No synced artists to show." : "No artists have been tracked yet."}
            </p>
          )}
        </div>
      </section>

      <section className="progression-section">
        <DiscographyProgressionGrid
          releases={realReleases}
          onReleaseSelect={handleReleaseSelect}
          hasLoadedFullDiscography={hasSelectedSpotifyDiscography}
          selectedArtistId={selectedArtistId}
          selectedArtistName={selectedArtistName}
        />
      </section>

      <section className="progression-section">
        <h2>Recent Milestones</h2>

        <div className="milestone-list">
          {milestones.length > 0 ? (
            milestones.map((milestone) => (
              <MilestoneCard
                title={milestone.title}
                description={milestone.description}
                unlocked={unlockedMilestones.includes(milestone.id)}
                key={milestone.id}
              />
            ))
          ) : (
            <MilestoneCard
              title="No milestones available"
              description="Milestones will appear here once progression data is loaded."
              unlocked={false}
            />
          )}
        </div>
      </section>
    </main>
  );
}

export default Progression;