import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/progression.css";

const BASE_EXP_TO_LEVEL = 100;

function getLevelFromTotalExp(totalExp) {
  return Math.floor((Number(totalExp) || 0) / BASE_EXP_TO_LEVEL) + 1;
}

function getCurrentLevelExp(totalExp) {
  return (Number(totalExp) || 0) % BASE_EXP_TO_LEVEL;
}

function ExpBar() {
  const progression = useProgression();

  const totalExp = Number(progression.totalExp) || 0;
  const realLevel = getLevelFromTotalExp(totalExp);
  const realMaxExp = BASE_EXP_TO_LEVEL;
  const realCurrentExp = getCurrentLevelExp(totalExp);

  const numericCurrentExp = Number(realCurrentExp) || 0;
  const numericMaxExp = Number(realMaxExp) > 0 ? Number(realMaxExp) : BASE_EXP_TO_LEVEL;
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