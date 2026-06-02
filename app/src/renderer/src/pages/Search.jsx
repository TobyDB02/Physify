import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchResults from "../components/Search/SearchResults";
import "../styles/search.css";

function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState({
    albums: [],
    artists: [],
    songs: []
  });
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [playbackError, setPlaybackError] = useState("");

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setSearchResults({ albums: [], artists: [], songs: [] });
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    const debounceId = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError("");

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
        setSearchResults({
          albums: data.albums || [],
          artists: data.artists || [],
          songs: data.tracks || []
        });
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
  }, [query]);

  function clearSearch() {
    setQuery("");
    setPlaybackError("");
  }

  function handleAlbumSelect(album) {
    if (!album?.id) return;
    navigate(`/albums/${album.id}`);
  }

  async function handleSongSelect(song) {
    setPlaybackError("");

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
    } catch (err) {
      setPlaybackError(err.message);
    }
  }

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

          <button className="secondary-button" type="button" onClick={clearSearch}>
            Clear
          </button>
        </div>
      </section>

      {searchLoading && <p className="search-status-message">Searching Spotify...</p>}
      {searchError && <p className="search-error-message">{searchError}</p>}
      {playbackError && <p className="search-error-message">{playbackError}</p>}

      <SearchResults
        albums={searchResults.albums}
        artists={searchResults.artists}
        songs={searchResults.songs}
        query={query}
        onAlbumSelect={handleAlbumSelect}
        onSongSelect={handleSongSelect}
      />
    </main>
  );
}

export default Search;