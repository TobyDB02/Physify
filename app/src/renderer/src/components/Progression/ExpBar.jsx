import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/progression.css";

function getFirstNumber(...values) {
  const foundValue = values.find((value) => Number.isFinite(Number(value)));
  return foundValue === undefined ? null : Number(foundValue);
}

function ExpBar({ currentExp, maxExp, level }) {
  const progression = useProgression();

  const realLevel = getFirstNumber(
    level,
    progression.level,
    progression.currentLevel,
    progression.userLevel,
    progression.progressionStats?.level,
    progression.calculatedProgression?.level
  ) || 1;

  const realMaxExp = getFirstNumber(
    maxExp,
    progression.maxExp,
    progression.expToNextLevel,
    progression.nextLevelExp,
    progression.progressionStats?.maxExp,
    progression.progressionStats?.expToNextLevel,
    progression.calculatedProgression?.maxExp,
    progression.calculatedProgression?.expToNextLevel
  ) || 100;

  const realCurrentExp = getFirstNumber(
    currentExp,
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

  const numericCurrentExp = Number(realCurrentExp) || 0;
  const numericMaxExp = Number(realMaxExp) > 0 ? Number(realMaxExp) : 100;
  const clampedCurrentExp = Math.min(Math.max(numericCurrentExp, 0), numericMaxExp);
  const percentage = Math.min(Math.max((clampedCurrentExp / numericMaxExp) * 100, 0), 100);
  const roundedPercentage = Math.round(percentage);

  return (
    <div className="exp-progress-card">
      <div className="exp-progress-header">
        <div>
          <span className="exp-level-label">Level {realLevel}</span>
          <p>{roundedPercentage}% towards Level {Number(realLevel) + 1}</p>
        </div>

        <span className="exp-count-label">
          {clampedCurrentExp} / {numericMaxExp} EXP
        </span>
      </div>

      <div
        className="exp-bar"
        role="progressbar"
        aria-label={`EXP progress: ${roundedPercentage}%`}
        aria-valuemin="0"
        aria-valuemax={numericMaxExp}
        aria-valuenow={clampedCurrentExp}
      >
        <div className="exp-bar-fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

export default ExpBar;