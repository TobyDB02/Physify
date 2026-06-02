import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/progression.css";

function getFirstNumber(...values) {
  const foundValue = values.find((value) => Number.isFinite(Number(value)));
  return foundValue === undefined ? null : Number(foundValue);
}

function getLevelLabel(level) {
  if (level >= 20) return "Legendary Listener";
  if (level >= 15) return "Elite Listener";
  if (level >= 10) return "Dedicated Listener";
  if (level >= 5) return "Growing Listener";

  return "Listener";
}

function LevelBadge({ level, label, points, nextLevelPoints }) {
  const progression = useProgression();

  const realLevel = getFirstNumber(
    level,
    progression.level,
    progression.currentLevel,
    progression.userLevel,
    progression.progressionStats?.level,
    progression.calculatedProgression?.level
  ) || 1;

  const realPoints = getFirstNumber(
    points,
    progression.currentExp,
    progression.levelExp,
    progression.expInCurrentLevel,
    progression.progressionStats?.currentExp,
    progression.progressionStats?.levelExp,
    progression.calculatedProgression?.currentExp,
    progression.calculatedProgression?.levelExp,
    progression.totalExp,
    progression.progressionStats?.totalExp,
    progression.calculatedProgression?.totalExp
  ) || 0;

  const realNextLevelPoints = getFirstNumber(
    nextLevelPoints,
    progression.maxExp,
    progression.expToNextLevel,
    progression.nextLevelExp,
    progression.progressionStats?.maxExp,
    progression.progressionStats?.expToNextLevel,
    progression.calculatedProgression?.maxExp,
    progression.calculatedProgression?.expToNextLevel
  ) || 100;

  const safeLevel = realLevel > 0 ? realLevel : 1;
  const safeLabel = label || progression.label || progression.rankLabel || progression.progressionStats?.label || getLevelLabel(safeLevel);
  const safePoints = Math.max(Number(realPoints) || 0, 0);
  const safeNextLevelPoints = Number(realNextLevelPoints) > 0 ? Number(realNextLevelPoints) : 100;
  const clampedPoints = Math.min(safePoints, safeNextLevelPoints);
  const progressPercentage = Math.min(Math.max((clampedPoints / safeNextLevelPoints) * 100, 0), 100);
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
          {clampedPoints} / {safeNextLevelPoints} points to next level
        </p>
      </div>
    </section>
  );
}

export default LevelBadge;