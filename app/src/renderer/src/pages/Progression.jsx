import ExpBar from "../components/Progression/ExpBar";
import MilestoneCard from "../components/Progression/MilestoneCard";
import LevelBadge from "../components/Progression/LevelBadge";
import ArtistProgressCard from "../components/Progression/ArtistProgressCard";
import DiscographyProgressionGrid from "../components/Progression/DiscographyProgressionGrid";
import { useEffect, useMemo, useState } from "react";
import { useProgression } from "../context/ProgressionContext.jsx";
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

function isDiscographyCacheFresh(cachedDiscography, maxAgeMs = 24 * 60 * 60 * 1000) {
  if (!cachedDiscography?.cachedAt) return false;

  const cachedAtTime = new Date(cachedDiscography.cachedAt).getTime();

  if (!Number.isFinite(cachedAtTime)) return false;

  return Date.now() - cachedAtTime < maxAgeMs;
}

function Progression() {
  const progression = useProgression();
  const [artistDiscography, setArtistDiscography] = useState(null);
  const [artistDiscographyError, setArtistDiscographyError] = useState("");

  const {
    milestones = [],
    unlockedMilestones = [],
    songProgress = {},
    albumProgress = {},
    artistProgress = {},
    resetProgression
  } = progression;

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

  const selectedFirstBilledArtist = Object.values(firstBilledArtistCounts)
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

  const selectedArtist = useMemo(() => ({
    id: selectedArtistId,
    name: selectedArtistName,
    imageUrl: selectedArtistProgress?.imageUrl || "",
    genres: selectedFirstBilledArtist ? ["first-billed artist", "tracked listening"] : ["listen to songs to build progress"],
    totalReleases: artistDiscography?.totalAlbums || selectedArtistTotalAlbums,
    completedReleases: selectedArtistAlbums.filter((album) => Number(album.playCount) > 0).length,
    totalTracks: artistDiscography?.totalSongs || selectedArtistTotalSongs,
    listenedTracks: selectedArtistListenedSongs
  }), [
    artistDiscography,
    selectedArtistId,
    selectedArtistName,
    selectedArtistProgress,
    selectedFirstBilledArtist,
    selectedArtistTotalAlbums,
    selectedArtistAlbums,
    selectedArtistTotalSongs,
    selectedArtistListenedSongs
  ]);

  useEffect(() => {
    if (!selectedArtist?.id || selectedArtist.id === "No artist tracked yet") {
      setArtistDiscography(null);
      setArtistDiscographyError("");
      return;
    }

    let ignoreRequest = false;

    async function loadArtistDiscography() {
      try {
        setArtistDiscographyError("");

        const cacheResponse = await fetch("http://127.0.0.1:5050/api/local-data/artist-discography-cache");
        const cacheData = await cacheResponse.json();

        if (cacheResponse.ok) {
          const cachedDiscography = cacheData[selectedArtist.id];

          if (isDiscographyCacheFresh(cachedDiscography)) {
            if (!ignoreRequest) {
              setArtistDiscography(cachedDiscography);
            }
            return;
          }
        }

        const response = await fetch(
          `http://127.0.0.1:5050/api/artists/${selectedArtist.id}/discography?maxAlbums=500&includeTracks=false`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.details || data.error || "Failed to load artist discography");
        }

        const discographyToCache = {
          ...data,
          artistId: selectedArtist.id,
          artistName: selectedArtist.name,
          cachedAt: new Date().toISOString()
        };

        if (!ignoreRequest) {
          setArtistDiscography(discographyToCache);
        }

        await fetch("http://127.0.0.1:5050/api/local-data/artist-discography-cache", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(cacheResponse.ok ? cacheData : {}),
            [selectedArtist.id]: discographyToCache
          })
        });
      } catch (err) {
        try {
          const fallbackCacheResponse = await fetch("http://127.0.0.1:5050/api/local-data/artist-discography-cache");
          const fallbackCacheData = await fallbackCacheResponse.json();
          const fallbackDiscography = fallbackCacheData[selectedArtist.id];

          if (fallbackCacheResponse.ok && fallbackDiscography) {
            if (!ignoreRequest) {
              setArtistDiscography(fallbackDiscography);
              setArtistDiscographyError(`${err.message}. Showing saved discography cache.`);
            }
            return;
          }
        } catch {
          // Keep the original error message if the fallback cache cannot be read.
        }

        if (!ignoreRequest) {
          setArtistDiscography(null);
          setArtistDiscographyError(err.message);
        }
      }
    }

    loadArtistDiscography();

    return () => {
      ignoreRequest = true;
    };
  }, [selectedArtist?.id]);

  const spotifyReleases = artistDiscography?.releases || [];

  const realReleases = (spotifyReleases.length > 0 ? spotifyReleases : selectedArtistAlbums).map((album) => {
    const albumId = album.id || album.albumId;
    const albumName = album.name || album.title;
    const albumSongs = selectedArtistSongs.filter((song) => {
      return song.albumId === albumId || song.albumName === albumName;
    });
    const totalTracks = Number(album.totalTracks) || albumSongs.length;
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

  function handleViewDiscography(artist) {
    console.log("Viewing tracked discography for:", artist.name);
  }

  function handleReleaseSelect(release) {
    console.log("Selected tracked release:", release.name);
  }

  return (
    <main className="page progression-page">
      <section className="page-header">
        <p className="eyebrow-text">EXP and milestones</p>
        <h1>Progression</h1>
        <p>
          Earn EXP from Spotify listening, unlock milestones and track artist completion.
        </p>
      </section>

      <section className="feature-grid" aria-label="Progression overview">
        <LevelBadge
          level={level}
          label="Spotify Companion"
          points={Number(currentExp)}
          nextLevelPoints={Number(expToNextLevel)}
        />

        <article className="feature-card">
          <h3>Total EXP</h3>
          <p>{totalExp} EXP</p>
        </article>

        <article className="feature-card">
          <h3>Milestones</h3>
          <p>{unlockedMilestoneCount} / {totalMilestoneCount} unlocked</p>
        </article>

        <article className="feature-card">
          <h3>Tracked Progress</h3>
          <p>{songsTracked} songs · {albumsTracked} albums · {artistsTracked} artists</p>
        </article>
      </section>

      <section className="progression-section">
        <div className="progression-section-header">
          <div>
            <h2>EXP Progress</h2>
            <p>EXP is built from completed Spotify tracks recorded by Physify.</p>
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
        <ArtistProgressCard
          artist={selectedArtist}
          onViewDiscography={handleViewDiscography}
        />
        {artistDiscographyError && (
          <p className="progression-error-message">{artistDiscographyError}</p>
        )}
      </section>

      <section className="progression-section">
        <DiscographyProgressionGrid
          releases={realReleases}
          onReleaseSelect={handleReleaseSelect}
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