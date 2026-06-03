import SimplifiedPlayer from "../components/Player/SimplifiedPlayer";
import "../styles/simplified.css";

function SimplifiedView() {
  return (
    <main className="page simplified-page simplified-page--hide-queue">
      <section className="page-header">
        <p className="eyebrow-text">Minimal playback mode</p>
        <h1>Simplified View</h1>
        <p>
          A focused Spotify companion view for quick playback controls and current album information.
        </p>
      </section>

      <SimplifiedPlayer />
    </main>
  );
}

export default SimplifiedView;