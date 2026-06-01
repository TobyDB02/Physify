import { createContext, useContext, useMemo, useState } from "react";

const StatsContext = createContext(null);

const initialStats = {
  totalMinutesListened: 0,
  artistsTracked: 0,
  songsTracked: 0,
  albumsTracked: 0,
  playlistsTracked: 0,
  topArtist: null,
  topSong: null,
  topAlbum: null
};

function StatsProvider({ children }) {
  const [stats, setStats] = useState(initialStats);
  const [songStats, setSongStats] = useState({});
  const [albumStats, setAlbumStats] = useState({});
  const [artistStats, setArtistStats] = useState({});
  const [playlistStats, setPlaylistStats] = useState({});

  function recordListen({
    songId,
    songName,
    albumId,
    albumName,
    artistId,
    artistName,
    playlistId = null,
    playlistName = null,
    listenedSeconds = 0
  }) {
    const listenedMinutes = Math.floor(listenedSeconds / 60);

    setSongStats((previousStats) => ({
      ...previousStats,
      [songId]: {
        id: songId,
        name: songName,
        playCount: (previousStats[songId]?.playCount || 0) + 1,
        totalSeconds: (previousStats[songId]?.totalSeconds || 0) + listenedSeconds
      }
    }));

    setAlbumStats((previousStats) => ({
      ...previousStats,
      [albumId]: {
        id: albumId,
        name: albumName,
        playCount: (previousStats[albumId]?.playCount || 0) + 1,
        totalSeconds: (previousStats[albumId]?.totalSeconds || 0) + listenedSeconds
      }
    }));

    setArtistStats((previousStats) => ({
      ...previousStats,
      [artistId]: {
        id: artistId,
        name: artistName,
        totalSeconds: (previousStats[artistId]?.totalSeconds || 0) + listenedSeconds
      }
    }));

    if (playlistId) {
      setPlaylistStats((previousStats) => ({
        ...previousStats,
        [playlistId]: {
          id: playlistId,
          name: playlistName,
          totalSeconds: (previousStats[playlistId]?.totalSeconds || 0) + listenedSeconds
        }
      }));
    }

    setStats((previousStats) => ({
      ...previousStats,
      totalMinutesListened: previousStats.totalMinutesListened + listenedMinutes
    }));
  }

  function resetStats() {
    setStats(initialStats);
    setSongStats({});
    setAlbumStats({});
    setArtistStats({});
    setPlaylistStats({});
  }

  const calculatedStats = useMemo(() => {
    const songs = Object.values(songStats);
    const albums = Object.values(albumStats);
    const artists = Object.values(artistStats);
    const playlists = Object.values(playlistStats);

    const topSong = songs.toSorted((a, b) => b.playCount - a.playCount)[0] || null;
    const topAlbum = albums.toSorted((a, b) => b.playCount - a.playCount)[0] || null;
    const topArtist = artists.toSorted((a, b) => b.totalSeconds - a.totalSeconds)[0] || null;

    return {
      ...stats,
      songsTracked: songs.length,
      albumsTracked: albums.length,
      artistsTracked: artists.length,
      playlistsTracked: playlists.length,
      topSong,
      topAlbum,
      topArtist
    };
  }, [stats, songStats, albumStats, artistStats, playlistStats]);

  const value = useMemo(
    () => ({
      stats: calculatedStats,
      songStats,
      albumStats,
      artistStats,
      playlistStats,
      recordListen,
      resetStats
    }),
    [calculatedStats, songStats, albumStats, artistStats, playlistStats]
  );

  return <StatsContext.Provider value={value}>{children}</StatsContext.Provider>;
}

function useStats() {
  const context = useContext(StatsContext);

  if (!context) {
    throw new Error("useStats must be used inside a StatsProvider");
  }

  return context;
}

export { StatsProvider, useStats };