import "../../styles/progression.css";

function ExpBar({ currentExp = 0, maxExp = 100, level = 1 }) {
    const numericCurrentExp = Number(currentExp) || 0;
    const numericMaxExp = Number(maxExp) > 0 ? Number(maxExp) : 100;
    const clampedCurrentExp = Math.min(Math.max(numericCurrentExp, 0), numericMaxExp);
    const percentage = Math.min(Math.max((clampedCurrentExp / numericMaxExp) * 100, 0), 100);
    const roundedPercentage = Math.round(percentage);

    return (
        <div className="exp-progress-card">
            <div className="exp-progress-header">
                <div>
                    <span className="exp-level-label">Level {level}</span>
                    <p>{roundedPercentage}% towards Level {Number(level) + 1}</p>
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