

import "../../styles/progression.css";

function ExpBar({ currentExp = 0, maxExp = 100, level = 1 }) {
  const safeMaxExp = maxExp > 0 ? maxExp : 100;
  const percentage = Math.min(Math.max((currentExp / safeMaxExp) * 100, 0), 100);

  return (
    <div className="exp-progress-card">
      <div className="exp-progress-header">
        <span>Level {level}</span>
        <span>{currentExp} / {safeMaxExp} EXP</span>
      </div>

      <div className="exp-bar" aria-label={`EXP progress: ${Math.round(percentage)}%`}>
        <div className="exp-bar-fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

export default ExpBar;