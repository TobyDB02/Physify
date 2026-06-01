import { useLibrary } from "../context/LibraryContext.jsx";
import "../styles/library.css";
import "../styles/artists.css";

function Artists() {
  const { artists, followArtist, unfollowArtist } = useLibrary();

  return (
    <main className="page artists-page">
      <section className="page-header">
        <p className="eyebrow-text">Artist overview</p>
        <h1>Artists</h1>
        <p>
          View Spotify artists, discography progress, listened albums and unlistened releases.
        </p>
      </section>

      <section className="artist-search-section" aria-label="Artist search">
        <input
          className="library-search"
          type="search"
          placeholder="Search for an artist"
          aria-label="Search artists"
        />

        <button className="primary-button" type="button">
          Search Artist
        </button>
      </section>

      <section className="feature-grid" aria-label="Artist feature overview">
        <article className="feature-card">
          <h3>Artists Tracked</h3>
          <p>{artists.length} demo artist{artists.length === 1 ? "" : "s"} available.</p>
        </article>

        <article className="feature-card">
          <h3>Discography Completion</h3>
          <p>See what percentage of an artist's music you have listened to.</p>
        </article>

        <article className="feature-card">
          <h3>Greyscale Covers</h3>
          <p>Unlistened albums can appear greyed out until you listen to them.</p>
        </article>

        <article className="feature-card">
          <h3>Artist Milestones</h3>
          <p>Unlock milestones for first listens, full albums and artist completion.</p>
        </article>
      </section>

      <section className="artist-discography-section">
        <h2>Artists</h2>

        <div className="album-placeholder-grid">
          {artists.map((artist) => (
            <article className="album-placeholder-card" key={artist.id}>
              <div className="album-cover-placeholder">Artist</div>
              <h3>{artist.name}</h3>
              <p>Genres: {artist.genres.join(", ")}</p>
              <p>Discography listened: {artist.discographyCompletion}%</p>

              <button
                className={artist.followed ? "secondary-button" : "primary-button"}
                type="button"
                onClick={() =>
                  artist.followed ? unfollowArtist(artist.id) : followArtist(artist.id)
                }
              >
                {artist.followed ? "Unfollow" : "Follow Artist"}
              </button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Artists;