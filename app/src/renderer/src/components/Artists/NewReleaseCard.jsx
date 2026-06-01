import "../../styles/artists.css";

function NewReleaseCard({ release, onSelect }) {
  if (!release) return null;

  function handleSelect() {
    onSelect?.(release);
  }

  return (
    <article className={release.listened ? "new-release-card" : "new-release-card unlistened"}>
      <button className="new-release-button" type="button" onClick={handleSelect}>
        <div className="new-release-cover">
          {release.coverImage ? (
            <img src={release.coverImage} alt={`${release.title} cover`} />
          ) : (
            <span>Release</span>
          )}
        </div>

        <div className="new-release-content">
          <p className="new-release-type">{release.type || "Album"}</p>
          <h3>{release.title}</h3>
          <p>{release.artistName}</p>
          <p className="new-release-date">
            {release.releaseDate || "Release date unavailable"}
          </p>
          <span className={release.listened ? "release-status listened" : "release-status"}>
            {release.listened ? "Listened" : "Unlistened"}
          </span>
        </div>
      </button>
    </article>
  );
}

export default NewReleaseCard;
