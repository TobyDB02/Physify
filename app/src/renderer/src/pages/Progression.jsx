import "../styles/progression.css";

function Progression() {
  return (
    <main className="page progression-page">
      <section className="page-header">
        <p className="eyebrow-text">EXP and milestones</p>
        <h1>Progression</h1>
        <p>
          Earn EXP from Spotify listening, unlock milestones and track artist completion.
        </p>
      </section>

      <section className="feature-grid" aria-label="Progression overview">
        <article className="feature-card">
          <h3>Current Level</h3>
          <p>Level 1</p>
        </article>

        <article className="feature-card">
          <h3>Total EXP</h3>
          <p>0 EXP</p>
        </article>

        <article className="feature-card">
          <h3>Milestones</h3>
          <p>No milestones unlocked yet.</p>
        </article>

        <article className="feature-card">
          <h3>Artist Completion</h3>
          <p>0% average completion</p>
        </article>
      </section>

      <section className="progression-section">
        <h2>EXP Progress</h2>

        <div className="exp-progress-card">
          <div className="exp-progress-header">
            <span>Level 1</span>
            <span>0 / 100 EXP</span>
          </div>

          <div className="exp-bar" aria-label="EXP progress bar">
            <div className="exp-bar-fill" style={{ width: "0%" }} />
          </div>
        </div>
      </section>

      <section className="progression-section">
        <h2>Recent Milestones</h2>

        <div className="milestone-list">
          <article className="feature-card">
            <h3>First Listen</h3>
            <p>Listen to your first Spotify track through Physify tracking.</p>
          </article>

          <article className="feature-card">
            <h3>Album Explorer</h3>
            <p>Listen to every song on an album for the first time.</p>
          </article>

          <article className="feature-card">
            <h3>Artist Completionist</h3>
            <p>Reach 100% listened completion for an artist discography.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default Progression;