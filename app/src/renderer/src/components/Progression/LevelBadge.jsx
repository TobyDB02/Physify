import "../../styles/progression.css";

function LevelBadge({ level = 1, label = "Listener", points = 0, nextLevelPoints = 100 }) {
  const safeLevel = Number.isFinite(level) && level > 0 ? level : 1;
  const safeLabel = label || "Listener";
  const safePoints = Number.isFinite(points) ? points : 0;
  const safeNextLevelPoints = Number.isFinite(nextLevelPoints) && nextLevelPoints > 0 ? nextLevelPoints : 100;
  const progressPercentage = Math.min(Math.max((safePoints / safeNextLevelPoints) * 100, 0), 100);
  const roundedProgressPercentage = Math.round(progressPercentage);

  return (
    <section className="level-badge" aria-label="User listening level">
      <div className="level-badge__icon">
        <span>{safeLevel}</span>
      </div>

      <div className="level-badge__content">
        <p className="level-badge__eyebrow">Level {safeLevel}</p>
        <h2 className="level-badge__title">{safeLabel}</h2>

        <div
          className="level-badge__progress"
          role="progressbar"
          aria-label={`${roundedProgressPercentage}% progress to next level`}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={roundedProgressPercentage}
        >
          <div
            className="level-badge__progress-fill"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <p className="level-badge__points">
          {safePoints} / {safeNextLevelPoints} points to next level
        </p>
      </div>
    </section>
  );
}

export default LevelBadge;