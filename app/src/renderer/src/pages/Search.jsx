import { useMemo, useState } from "react";
import SearchResults from "../components/Search/SearchResults";
import { useLibrary } from "../context/LibraryContext.jsx";
import "../styles/search.css";

function Search() {
  const { albums, artists } = useLibrary();
  const [query, setQuery] = useState("");

  const normalisedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalisedQuery) {
      return {
        albums: [],
        artists: [],
        songs: []
      };
    }

    const matchingArtists = artists.filter((artist) =>
      artist.name.toLowerCase().includes(normalisedQuery) ||
      artist.genres.some((genre) => genre.toLowerCase().includes(normalisedQuery))
    );

    const matchingAlbums = albums.filter((album) => {
      const matchesAlbum = album.title.toLowerCase().includes(normalisedQuery);
      const matchesArtist = album.artistName.toLowerCase().includes(normalisedQuery);
      const matchesGenre = album.genre.toLowerCase().includes(normalisedQuery);
      const matchesSong = album.songs.some((song) =>
        song.title.toLowerCase().includes(normalisedQuery)
      );

      return matchesAlbum || matchesArtist || matchesGenre || matchesSong;
    });

    const matchingSongs = albums.flatMap((album) =>
      album.songs
        .filter((song) =>
          song.title.toLowerCase().includes(normalisedQuery) ||
          album.title.toLowerCase().includes(normalisedQuery) ||
          album.artistName.toLowerCase().includes(normalisedQuery)
        )
        .map((song) => ({
          ...song,
          albumId: album.id,
          albumName: album.title,
          artistName: album.artistName,
          genre: album.genre
        }))
    );

    return {
      albums: matchingAlbums,
      artists: matchingArtists,
      songs: matchingSongs
    };
  }, [albums, artists, normalisedQuery]);

  function clearSearch() {
    setQuery("");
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
          Search Physify demo library
        </label>

        <div className="search-input-row">
          <input
            id="search-input"
            className="search-input"
            type="search"
            placeholder="Try Demo Artist, Alternative, or Opening Track"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <button className="secondary-button" type="button" onClick={clearSearch}>
            Clear
          </button>
        </div>
      </section>

      <SearchResults
        albums={searchResults.albums}
        artists={searchResults.artists}
        songs={searchResults.songs}
        query={query}
      />
    </main>
  );
}

export default Search;