import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchResults from "../components/Search/SearchResults";
import { usePlayer } from "../context/PlayerContext.jsx";
import { useSearch } from "../context/SearchContext.jsx";
import { useProgression } from "../context/ProgressionContext.jsx";
import "../styles/search.css";

function Search() {
  const navigate = useNavigate();
  const { playTrack, setIsPlaying } = usePlayer();
  const { songProgress } = useProgression();
  const {
    query,
    setQuery,
    searchResults,
    setSearchResults,
    searchLoading,
    setSearchLoading,
    searchError,
    setSearchError,
    lastSearchQuery,
    clearSearch,
    saveSearchResults
  } = useSearch();
  const [playbackError, setPlaybackError] = useState("");

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      const hasResults = searchResults.albums.length + searchResults.artists.length + searchResults.songs.length > 0;

      if (hasResults) {
        setSearchResults({ albums: [], artists: [], songs: [] });
      }

      if (searchError) {
        setSearchError("");
      }

      if (searchLoading) {
        setSearchLoading(false);
      }

      return;
    }

    if (trimmedQuery === lastSearchQuery && searchResults.albums.length + searchResults.artists.length + searchResults.songs.length > 0) {
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    setSearchError("");

    const controller = new AbortController();
    const debounceId = window.setTimeout(async () => {
      try {
        const searchParams = new URLSearchParams({
          q: trimmedQuery,
          type: "album,artist,track",
          limit: "8"
        });

        const response = await fetch(`http://127.0.0.1:5050/api/search?${searchParams.toString()}`, {
          signal: controller.signal
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(errorData?.details || errorData?.error || "Failed to search Spotify");
        }

        const data = await response.json();
        saveSearchResults(trimmedQuery, data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setSearchError(err.message);
          setSearchResults({ albums: [], artists: [], songs: [] });
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 400);

    return () => {
      window.clearTimeout(debounceId);
      controller.abort();
    };
  }, [query, lastSearchQuery, searchResults.albums.length, searchResults.artists.length, searchResults.songs.length, saveSearchResults, setSearchError, setSearchLoading, setSearchResults]);

  function handleClearSearch() {
    clearSearch();
    setPlaybackError("");
  }

  function handleAlbumSelect(album) {
    if (!album?.id) return;
    navigate(`/albums/${album.id}`, {
      state: {
        album
      }
    });
  }

  async function handleSongSelect(song) {
    setPlaybackError("");
    setIsPlaying(false);

    if (!song?.uri) {
      setPlaybackError("This track is not playable through Spotify.");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:5050/api/spotify/play", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          uri: song.uri
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.details || errorData?.error || "Failed to play Spotify track");
      }

      playTrack({
        id: song.id,
        title: song.title || "Unknown Track",
        artist: song.artistName || "Unknown Artist",
        album: song.albumName || "Unknown Album",
        albumImageUrl: song.imageUrl || song.coverImage || song.albumCover || null,
        albumCover: song.coverImage || song.imageUrl || song.albumCover || null,
        coverImage: song.coverImage || song.imageUrl || song.albumCover || null,
        imageUrl: song.imageUrl || song.coverImage || song.albumCover || null,
        durationMs: song.durationMs || 0,
        progressMs: 0,
        uri: song.uri
      });
    } catch (err) {
      setPlaybackError(err.message);
    }
  }

  const normalisedArtists = (searchResults.artists || []).map((artist) => ({
    ...artist,
    imageUrl: artist.imageUrl || artist.artistImageUrl || artist.images?.[0]?.url || artist.images?.[1]?.url || null,
    artistImageUrl: artist.artistImageUrl || artist.imageUrl || artist.images?.[0]?.url || artist.images?.[1]?.url || null
  }));

  const normalisedSongs = (searchResults.songs || []).map((song) => {
    const matchingProgress = songProgress?.[song.id] ||
      Object.values(songProgress || {}).find((trackedSong) => {
        return trackedSong?.songId === song.id ||
          trackedSong?.id === song.id ||
          trackedSong?.songName === song.title ||
          trackedSong?.title === song.title;
      });

    return {
      ...song,
      imageUrl: song.imageUrl || song.coverImage || song.albumCover || song.images?.[0]?.url || null,
      coverImage: song.coverImage || song.imageUrl || song.albumCover || song.images?.[0]?.url || null,
      albumCover: song.albumCover || song.coverImage || song.imageUrl || song.images?.[0]?.url || null,
      listened: Boolean(song.listened || Number(matchingProgress?.playCount) > 0)
    };
  });

  return (
    <main className="page search-page">
      <section className="page-header">
        <p className="eyebrow-text">Spotify search</p>
        <h1>Search</h1>
        <p>Search for Spotify artists, albums, songs and playlists.</p>
      </section>

      <section className="search-panel" aria-label="Search controls">
        <label className="search-label" htmlFor="search-input">
          Search Spotify
        </label>

        <div className="search-input-row">
          <input
            id="search-input"
            className="search-input"
            type="search"
            placeholder="Search artists, albums or tracks"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <button className="secondary-button" type="button" onClick={handleClearSearch}>
            Clear
          </button>
        </div>
      </section>

      {searchLoading && <p className="search-status-message">Searching Spotify...</p>}
      {searchError && <p className="search-error-message">{searchError}</p>}
      {playbackError && <p className="search-error-message">{playbackError}</p>}

      <SearchResults
        albums={searchResults.albums}
        artists={normalisedArtists}
        songs={normalisedSongs}
        query={query}
        isLoading={searchLoading}
        onAlbumSelect={handleAlbumSelect}
        onSongSelect={handleSongSelect}
      />
    </main>
  );
}

export default Search;