

import "../../styles/search.css";

function SearchResults({ albums = [], artists = [], songs = [], query = "" }) {
  const hasQuery = query.trim().length > 0;
  const hasResults = albums.length > 0 || artists.length > 0 || songs.length > 0;

  if (!hasQuery) {
    return (
      <section className="search-results empty-state" aria-label="Search results">
        <h2>Search Results</h2>
        <p>Enter an artist, album or song name to search your demo Physify library.</p>
      </section>
    );
  }

  if (!hasResults) {
    return (
      <section className="search-results empty-state" aria-label="Search results">
        <h2>Search Results</h2>
        <p>No results found for <strong>{query}</strong>.</p>
      </section>
    );
  }

  return (
    <section className="search-results" aria-label="Search results">
      <div className="search-results-header">
        <h2>Search Results</h2>
        <p>
          Showing results for <strong>{query}</strong>
        </p>
      </div>

      {artists.length > 0 && (
        <div className="search-result-group">
          <h3>Artists</h3>
          <div className="search-result-list">
            {artists.map((artist) => (
              <article className="search-result-card" key={artist.id}>
                <div className="search-result-artwork">Artist</div>
                <div>
                  <h4>{artist.name}</h4>
                  <p>{artist.genres.join(", ")}</p>
                  <p>Discography listened: {artist.discographyCompletion}%</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {albums.length > 0 && (
        <div className="search-result-group">
          <h3>Albums</h3>
          <div className="search-result-list">
            {albums.map((album) => (
              <article
                className={album.listened ? "search-result-card" : "search-result-card unlistened"}
                key={album.id}
              >
                <div className="search-result-artwork">
                  {album.coverImage ? (
                    <img src={album.coverImage} alt={`${album.title} cover`} />
                  ) : (
                    "Album"
                  )}
                </div>
                <div>
                  <h4>{album.title}</h4>
                  <p>{album.artistName}</p>
                  <p>{album.genre} · {album.completionPercentage}% listened</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {songs.length > 0 && (
        <div className="search-result-group">
          <h3>Songs</h3>
          <div className="search-result-list">
            {songs.map((song) => (
              <article className="search-result-card compact" key={song.id}>
                <div className="search-result-artwork">Song</div>
                <div>
                  <h4>{song.title}</h4>
                  <p>{song.artistName} · {song.albumName}</p>
                  <p>{song.playCount} play{song.playCount === 1 ? "" : "s"}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default SearchResults;