import { useLibrary } from "../context/LibraryContext.jsx";
import "../styles/following.css";

function Following() {
  const { followedArtists, artists, followArtist, unfollowArtist } = useLibrary();
  const unfollowedArtists = artists.filter((artist) => !artist.followed);

  return (
    <main className="page following-page">
      <section className="page-header">
        <p className="eyebrow-text">Artist tracking</p>
        <h1>Following</h1>
        <p>
          Follow artists inside Physify and view new Spotify releases in one place.
        </p>
      </section>

      <section className="feature-grid" aria-label="Following overview">
        <article className="feature-card">
          <h3>Followed Artists</h3>
          <p>{followedArtists.length} artist{followedArtists.length === 1 ? "" : "s"} followed.</p>
        </article>

        <article className="feature-card">
          <h3>New Releases</h3>
          <p>New albums and singles from followed artists will appear here.</p>
        </article>

        <article className="feature-card">
          <h3>Unlistened Releases</h3>
          <p>Filter new releases you have not listened to yet.</p>
        </article>

        <article className="feature-card">
          <h3>Artist Progress</h3>
          <p>Track how much of each followed artist's discography you have heard.</p>
        </article>
      </section>

      <section className="following-section">
        <h2>Tracked Artists</h2>

        {followedArtists.length === 0 ? (
          <p>No followed artists yet. Follow an artist below to start tracking them.</p>
        ) : (
          <div className="artist-placeholder-list">
            {followedArtists.map((artist) => (
              <article className="feature-card" key={artist.id}>
                <h3>{artist.name}</h3>
                <p>Genres: {artist.genres.join(", ")}</p>
                <p>Discography listened: {artist.discographyCompletion}%</p>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => unfollowArtist(artist.id)}
                >
                  Unfollow
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="following-section">
        <h2>Discover Artists</h2>

        {unfollowedArtists.length === 0 ? (
          <p>All demo artists are currently followed.</p>
        ) : (
          <div className="artist-placeholder-list">
            {unfollowedArtists.map((artist) => (
              <article className="feature-card" key={artist.id}>
                <h3>{artist.name}</h3>
                <p>Genres: {artist.genres.join(", ")}</p>
                <p>Discography listened: {artist.discographyCompletion}%</p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => followArtist(artist.id)}
                >
                  Follow Artist
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Following;