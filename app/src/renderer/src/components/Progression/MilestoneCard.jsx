

import "../../styles/progression.css";

function MilestoneCard({ title, description, unlocked = false }) {
  return (
    <article className={unlocked ? "milestone-card unlocked" : "milestone-card locked"}>
      <div className="milestone-icon" aria-hidden="true">
        {unlocked ? "✓" : "锁"}
      </div>

      <div className="milestone-content">
        <h3>{title}</h3>
        <p>{description}</p>
        <span className="milestone-status">
          {unlocked ? "Unlocked" : "Locked"}
        </span>
      </div>
    </article>
  );
}

export default MilestoneCard;