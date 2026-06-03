import ArtistCard from "../Artists/ArtistCard";
import "../../styles/search.css";

function SearchResults({
  albums = [],
  artists = [],
  songs = [],
  query = "",
  isLoading = false,
  onAlbumSelect,
  onSongSelect
}) {
  const hasQuery = query.trim().length > 0;
  const hasResults = albums.length > 0 || artists.length > 0 || songs.length > 0;

  if (!hasQuery) {
    return (
      <section className="search-results empty-state" aria-label="Search results">
        <h2>Search Results</h2>
        <p>Enter an artist, album or song name to search Spotify.</p>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="search-results empty-state" aria-label="Search results">
        <h2>Search Results</h2>
        <p>Searching Spotify...</p>
      </section>
    );
  }

  if (hasQuery && !hasResults) {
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
              <ArtistCard
                key={artist.id || artist.name}
                artist={{
                  ...artist,
                  name: artist.name || "Unknown Artist",
                  genres: artist.genres || [],
                  imageUrl: artist.imageUrl || artist.artistImageUrl || artist.images?.[0]?.url || artist.images?.[1]?.url || null,
                  artistImageUrl: artist.artistImageUrl || artist.imageUrl || artist.images?.[0]?.url || artist.images?.[1]?.url || null,
                  discographyCompletion: artist.discographyCompletion || 0,
                  isFollowed: artist.isFollowed || false
                }}
              />
            ))}
          </div>
        </div>
      )}

      {albums.length > 0 && (
        <div className="search-result-group">
          <h3>Albums</h3>
          <div className="search-result-list">
            {albums.map((album) => {
              const albumTitle = album.title || "Unknown Album";
              const artistName = album.artistName || "Unknown Artist";

              return (
                <button
                  className={album.listened ? "search-result-card" : "search-result-card unlistened"}
                  key={album.id || albumTitle}
                  type="button"
                  onClick={() => onAlbumSelect?.(album)}
                  disabled={!onAlbumSelect}
                >
                  <div className="search-result-artwork">
                    {album.coverImage ? (
                      <img src={album.coverImage} alt={`${albumTitle} cover`} />
                    ) : (
                      "Album"
                    )}
                  </div>
                  <div>
                    <h4>{albumTitle}</h4>
                    <p>{artistName}</p>
                    <p>{album.releaseDate || album.genre || "Album"}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {songs.length > 0 && (
        <div className="search-result-group">
          <h3>Songs</h3>
          <div className="search-result-list">
            {songs.map((song) => {
              const songTitle = song.title || "Unknown Track";
              const albumName = song.albumName || "Unknown Album";
              const artistName = song.artistName || "Unknown Artist";

              return (
                <button
                  className={song.listened ? "search-result-card compact" : "search-result-card compact unlistened"}
                  key={song.id || songTitle}
                  type="button"
                  onClick={() => onSongSelect?.(song)}
                  disabled={!song.uri || !onSongSelect}
                >
                  <div className="search-result-artwork">
                    {song.coverImage ? (
                      <img src={song.coverImage} alt={`${albumName} cover`} />
                    ) : (
                      "Song"
                    )}
                  </div>
                  <div>
                    <h4>{songTitle}</h4>
                    <p>{artistName} · {albumName}</p>
                    <p>{song.durationMs ? `${Math.round(song.durationMs / 1000)} seconds` : "Track"}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default SearchResults;