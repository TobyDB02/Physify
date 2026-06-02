import ExpBar from "../components/Progression/ExpBar";
import MilestoneCard from "../components/Progression/MilestoneCard";
import LevelBadge from "../components/Progression/LevelBadge";
import ArtistProgressCard from "../components/Progression/ArtistProgressCard";
import DiscographyProgressionGrid from "../components/Progression/DiscographyProgressionGrid";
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

  const selectedArtist = {
    name: "Demo Artist",
    imageUrl: "",
    genres: ["progressive listening", "spotify companion"],
    totalReleases: Math.max(albumsTracked, 3),
    completedReleases: Math.min(albumsTracked, Math.max(albumsTracked, 3)),
    totalTracks: Math.max(songsTracked, 30),
    listenedTracks: songsTracked
  };

  const demoReleases = [
    {
      id: "demo-album-001",
      name: "Demo Album One",
      releaseYear: "2026",
      type: "Album",
      imageUrl: "",
      progress: albumsTracked > 0 ? 100 : 35
    },
    {
      id: "demo-album-002",
      name: "Deep Cuts Collection",
      releaseYear: "2025",
      type: "Album",
      imageUrl: "",
      progress: songsTracked > 0 ? 60 : 15
    },
    {
      id: "demo-single-001",
      name: "Opening Track",
      releaseYear: "2026",
      type: "Single",
      imageUrl: "",
      progress: songProgress["demo-song-001"] ? 100 : 0
    }
  ];

  function handleViewDiscography(artist) {
    console.log("Viewing discography for:", artist.name);
  }

  function handleReleaseSelect(release) {
    console.log("Selected release:", release.name);
  }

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
        <LevelBadge
          level={level}
          label="Spotify Companion"
          points={Number(currentExp)}
          nextLevelPoints={Number(expToNextLevel)}
        />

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
        <ArtistProgressCard
          artist={selectedArtist}
          onViewDiscography={handleViewDiscography}
        />
      </section>

      <section className="progression-section">
        <DiscographyProgressionGrid
          releases={demoReleases}
          onReleaseSelect={handleReleaseSelect}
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