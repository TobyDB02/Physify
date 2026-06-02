import "../../styles/progression.css";

function DiscographyProgressionGrid({ releases = [], onReleaseSelect }) {
  if (!Array.isArray(releases) || releases.length === 0) {
    return (
      <section className="discography-progression" aria-label="Discography progression">
        <div className="discography-progression__empty">
          <h2>No discography loaded yet</h2>
          <p>Choose an artist to view your progress through their releases.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="discography-progression" aria-label="Discography progression">
      <div className="discography-progression__header">
        <div>
          <p className="discography-progression__eyebrow">Discography</p>
          <h2 className="discography-progression__title">Progression Grid</h2>
        </div>
        <p className="discography-progression__count">{releases.length} releases</p>
      </div>

      <div className="discography-progression__grid">
        {releases.map((release) => {
          const progress = Math.min(Math.max(Number(release.progress) || 0, 0), 100);
          const isComplete = progress >= 100;
          const releaseName = release.name || "Unknown Release";

          return (
            <button
              key={release.id || releaseName}
              type="button"
              className={`discography-card ${isComplete ? "discography-card--complete" : ""}`}
              onClick={() => onReleaseSelect?.(release)}
              disabled={!onReleaseSelect}
            >
              <div className="discography-card__image-wrapper">
                {release.imageUrl ? (
                  <img
                    className="discography-card__image"
                    src={release.imageUrl}
                    alt={`${releaseName} cover`}
                  />
                ) : (
                  <div className="discography-card__placeholder" aria-hidden="true">
                    ♪
                  </div>
                )}
              </div>

              <div className="discography-card__body">
                <h3 className="discography-card__title">{releaseName}</h3>
                <p className="discography-card__meta">
                  {release.releaseYear || "Unknown year"}
                  {release.type ? ` • ${release.type}` : ""}
                </p>

                <div
                  className="discography-card__progress"
                  role="progressbar"
                  aria-label={`${Math.round(progress)}% listened`}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={Math.round(progress)}
                >
                  <div
                    className="discography-card__progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="discography-card__status">
                  {isComplete ? "Complete" : `${Math.round(progress)}% listened`}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default DiscographyProgressionGrid;