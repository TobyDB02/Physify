import "../../styles/progression.css";

function MilestoneCard({ title = "Untitled milestone", description = "No description available", unlocked = false }) {
  const safeTitle = title || "Untitled milestone";
  const safeDescription = description || "No description available";
  const statusText = unlocked ? "Unlocked" : "Locked";

  return (
    <article
      className={unlocked ? "milestone-card unlocked" : "milestone-card locked"}
      aria-label={`${safeTitle} milestone: ${statusText}`}
    >
      <div className="milestone-icon" aria-hidden="true">
        {unlocked ? "✓" : "🔒"}
      </div>

      <div className="milestone-content">
        <h3>{safeTitle}</h3>
        <p>{safeDescription}</p>
        <span className="milestone-status">{statusText}</span>
      </div>
    </article>
  );
}

export default MilestoneCard;