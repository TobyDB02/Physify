import "../styles/following.css";

function Following() {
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
          <p>No followed artists yet.</p>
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

        <div className="artist-placeholder-list">
          <article className="feature-card">
            <h3>Artist Name</h3>
            <p>Discography listened: 0%</p>
          </article>

          <article className="feature-card">
            <h3>Artist Name</h3>
            <p>Discography listened: 0%</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default Following;