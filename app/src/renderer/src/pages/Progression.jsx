import ExpBar from "../components/Progression/ExpBar";
import MilestoneCard from "../components/Progression/MilestoneCard";
import { useProgression } from "../context/ProgressionContext.jsx";
import "../styles/progression.css";

function Progression() {
  const progression = useProgression();

  const {
    milestones = [],
    unlockedMilestones = [],
    songProgress = {},
    albumProgress = {},
    artistProgress = {},
    recordSongProgress,
    resetProgression
  } = progression;

  const totalExp = Number(progression.totalExp ?? 0);
  const expToNextLevel = Number(progression.expToNextLevel ?? 100);
  const level = Number(progression.level ?? 1);
  const currentExp = Number(progression.currentExp ?? totalExp % expToNextLevel);

  const songsTracked = Object.keys(songProgress).length;
  const albumsTracked = Object.keys(albumProgress).length;
  const artistsTracked = Object.keys(artistProgress).length;
  const unlockedMilestoneCount = unlockedMilestones.length;
  const totalMilestoneCount = milestones.length;

  function handleDemoListen() {
    recordSongProgress?.({
      songId: "demo-song-001",
      songName: "Opening Track",
      albumId: "demo-album-001",
      albumName: "Demo Album One",
      artistId: "demo-artist-001",
      artistName: "Demo Artist",
      durationSeconds: 214
    });
  }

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
          <p>Level {level}</p>
        </article>

        <article className="feature-card">
          <h3>Total EXP</h3>
          <p>{totalExp} EXP</p>
        </article>

        <article className="feature-card">
          <h3>Milestones</h3>
          <p>{unlockedMilestoneCount} / {totalMilestoneCount} unlocked</p>
        </article>

        <article className="feature-card">
          <h3>Tracked Progress</h3>
          <p>{songsTracked} songs · {albumsTracked} albums · {artistsTracked} artists</p>
        </article>
      </section>

      <section className="progression-section">
        <div className="progression-section-header">
          <div>
            <h2>EXP Progress</h2>
            <p>Demo listening currently adds EXP locally. Spotify listening can be connected later.</p>
          </div>

          <div className="progression-actions">
            <button className="primary-button" type="button" onClick={handleDemoListen}>
              Add Demo Listen
            </button>

            <button className="secondary-button" type="button" onClick={resetProgression}>
              Reset EXP
            </button>
          </div>
        </div>

        <ExpBar
          level={level}
          currentExp={Number(currentExp)}
          maxExp={Number(expToNextLevel)}
        />
      </section>

      <section className="progression-section">
        <h2>Recent Milestones</h2>

        <div className="milestone-list">
          {milestones.length > 0 ? (
            milestones.map((milestone) => (
              <MilestoneCard
                title={milestone.title}
                description={milestone.description}
                unlocked={unlockedMilestones.includes(milestone.id)}
                key={milestone.id}
              />
            ))
          ) : (
            <MilestoneCard
              title="No milestones available"
              description="Milestones will appear here once progression data is loaded."
              unlocked={false}
            />
          )}
        </div>
      </section>
    </main>
  );
}

export default Progression;