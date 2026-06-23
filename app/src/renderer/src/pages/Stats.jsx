import { useEffect, useState } from "react";
import { useStats } from "../context/StatsContext.jsx";
import { getThemeTextColor } from "../utils/themeUtils.js";
import { useProgression } from "../context/ProgressionContext.jsx";
import "../styles/stats.css";

function normaliseValue(value = "") {
  return String(value).trim().toLowerCase();
}

function normaliseId(value = "") {
  return String(value || "").trim();
}

function getStatsArtistId(artist = {}) {
  return normaliseId(artist.artistId || artist.id || artist.spotifyArtistId);
}

function getStatsSongId(song = {}) {
  return normaliseId(song.songId || song.trackId || song.id || song.spotifyTrackId);
}

function getStatsAlbumId(album = {}) {
  return normaliseId(album.albumId || album.id || album.spotifyAlbumId);
}

function getProgressionArtistImage(artist = {}) {
  return artist.artistImageUrl ||
    artist.imageUrl ||
    artist.artistImage ||
    artist.coverImage ||
    artist.images?.[0]?.url ||
    "";
}

function getDiscographyCacheArtists(cache = {}) {
  if (!cache) {
    return [];
  }

  if (Array.isArray(cache)) {
    return cache;
  }

  if (Array.isArray(cache.artists)) {
    return cache.artists;
  }

  if (cache.artistsById && typeof cache.artistsById === "object") {
    return Object.values(cache.artistsById);
  }

  if (cache.artistDiscographyCache && typeof cache.artistDiscographyCache === "object") {
    return Object.values(cache.artistDiscographyCache);
  }

  return Object.values(cache).filter((item) => item && typeof item === "object");
}

function findDiscographyCacheArtistByStatsId(cache = {}, statsArtist = {}) {
  const statsArtistId = getStatsArtistId(statsArtist);
  const statsArtistName = normaliseValue(statsArtist.name || statsArtist.artistName);
  const cacheArtists = getDiscographyCacheArtists(cache);

  return cacheArtists.find((artist) => {
    const artistId = normaliseId(artist.artistId || artist.id || artist.spotifyArtistId);
    const artistName = normaliseValue(artist.artistName || artist.name);

    return (statsArtistId && artistId === statsArtistId) ||
      (statsArtistName && artistName === statsArtistName);
  }) || null;
}

function getProgressionAlbumImage(item = {}) {
  return item.albumImageUrl || item.coverImage || item.imageUrl || item.images?.[0]?.url || "";
}

function findProgressionItemByStatsId(progressMap = {}, statsItem = {}, getStatsId) {
  const statsId = getStatsId(statsItem);
  const statsName = normaliseValue(statsItem.name || statsItem.artistName || statsItem.albumName || statsItem.title);

  if (statsId && progressMap[statsId]) {
    return progressMap[statsId];
  }

  return Object.values(progressMap || {}).find((item) => {
    const itemId = normaliseId(item.artistId || item.albumId || item.id || item.spotifyArtistId || item.spotifyAlbumId);
    const itemName = normaliseValue(item.name || item.artistName || item.albumName || item.title);

    return (statsId && itemId === statsId) ||
      (statsName && itemName === statsName);
  }) || null;
}

function findProgressionSongByStatsId(songProgress = {}, statsSong = {}) {
  const statsSongId = getStatsSongId(statsSong);
  const statsAlbumId = getStatsAlbumId(statsSong);

  if (statsSongId && songProgress[statsSongId]) {
    return songProgress[statsSongId];
  }

  return Object.values(songProgress || {}).find((song) => {
    return statsAlbumId && getStatsAlbumId(song) === statsAlbumId;
  }) || null;
}

function Stats() {
  const { stats } = useStats();
  const {
    artistProgress = {},
    songProgress = {},
    albumProgress = {}
  } = useProgression();

  const [artistDiscographyCache, setArtistDiscographyCache] = useState({});

  useEffect(() => {
    let isMounted = true;

    async function loadArtistDiscographyCache() {
      try {
        const response = await fetch("http://127.0.0.1:5050/api/local-data/artist-discography-cache");

        if (!response.ok) {
          return;
        }

        const cache = await response.json();

        if (isMounted) {
          setArtistDiscographyCache(cache);
        }
      } catch (err) {
        console.warn("[Stats] Could not load artist discography cache", err);
      }
    }

    loadArtistDiscographyCache();

    return () => {
      isMounted = false;
    };
  }, []);

  const topArtistName = stats.topArtist?.name || "No artist data yet.";
  const topSongName = stats.topSong?.name || "No song data yet.";
  const topAlbumName = stats.topAlbum?.name || "No album data yet.";

  const topArtist = findProgressionItemByStatsId(artistProgress, stats.topArtist || {}, getStatsArtistId);
  const topArtistFromDiscographyCache = findDiscographyCacheArtistByStatsId(artistDiscographyCache, stats.topArtist || {});
  const topSong = findProgressionSongByStatsId(songProgress, stats.topSong || {});
  const topAlbum = findProgressionItemByStatsId(albumProgress, stats.topAlbum || {}, getStatsAlbumId);

  const topArtistImage = getProgressionArtistImage(topArtist || {}) ||
    getProgressionArtistImage(topArtistFromDiscographyCache || {}) ||
    getProgressionArtistImage(stats.topArtist || {});
  const topSongImage = getProgressionAlbumImage(topSong || stats.topSong || {});
  const topAlbumImage = getProgressionAlbumImage(topAlbum || stats.topAlbum || {});

  return (
    <main className="page stats-page">
      <section className="page-header">
        <p className="eyebrow-text">Listening analytics</p>
        <h1>Stats</h1>
        <p>
          Track your Spotify listening habits through locally stored Physify data.
        </p>
      </section>

      <section className="feature-grid" aria-label="Listening statistics overview">
        <article className="feature-card stats-highlight-card stats-minutes-card">
          <div className="stats-minutes-circle">
            <strong>{stats.totalMinutesListened}</strong>
          </div>
          <span className="stats-highlight-label">Minutes Listened</span>
        </article>

        <article className="feature-card stats-highlight-card">
          <h3>Top Artist</h3>
          <div className="stats-highlight-image">
            {topArtistImage ? (
              <img src={topArtistImage} alt={`${topArtistName} artist`} />
            ) : (
              <span>{topArtistName.slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <span className="album-card-genre-badge stats-highlight-badge">{topArtistName}</span>
        </article>

        <article className="feature-card stats-highlight-card">
          <h3>Top Song</h3>
          <div className="stats-highlight-image">
            {topSongImage ? (
              <img src={topSongImage} alt={`${topSongName} album cover`} />
            ) : (
              <span>{topSongName.slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <span className="album-card-genre-badge stats-highlight-badge">{topSongName}</span>
        </article>

        <article className="feature-card stats-highlight-card">
          <h3>Top Album</h3>
          <div className="stats-highlight-image">
            {topAlbumImage ? (
              <img src={topAlbumImage} alt={`${topAlbumName} cover`} />
            ) : (
              <span>{topAlbumName.slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <span className="album-card-genre-badge stats-highlight-badge">{topAlbumName}</span>
        </article>
      </section>

      <section className="stats-section">
        <h2>Detailed Stats</h2>

        <div className="stats-list">
          <div className="stats-row">
            <span>Artists tracked</span>
            <strong>{stats.artistsTracked}</strong>
          </div>

          <div className="stats-row">
            <span>Songs tracked</span>
            <strong>{stats.songsTracked}</strong>
          </div>

          <div className="stats-row">
            <span>Albums tracked</span>
            <strong>{stats.albumsTracked}</strong>
          </div>

          <div className="stats-row">
            <span>Playlists tracked</span>
            <strong>{stats.playlistsTracked}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Stats;