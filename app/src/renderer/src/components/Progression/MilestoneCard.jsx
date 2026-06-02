import { useProgression } from "../../context/ProgressionContext.jsx";
import "../../styles/progression.css";

function getMilestoneKey(title, id) {
  return id || title;
}

function isMilestoneUnlocked({ milestoneKey, title, unlocked, progression }) {
  if (typeof unlocked === "boolean" && unlocked) return true;

  const unlockedMilestones = progression.unlockedMilestones || [];
  const milestoneProgress = progression.milestoneProgress || {};
  const progressionMilestones = progression.milestones || [];

  if (Array.isArray(unlockedMilestones)) {
    const matchedUnlockedMilestone = unlockedMilestones.some((milestone) => {
      if (typeof milestone === "string") return milestone === milestoneKey || milestone === title;
      return milestone?.id === milestoneKey || milestone?.title === title || milestone?.name === title;
    });

    if (matchedUnlockedMilestone) return true;
  }

  if (milestoneProgress[milestoneKey]?.unlocked || milestoneProgress[title]?.unlocked) {
    return true;
  }

  if (Array.isArray(progressionMilestones)) {
    return progressionMilestones.some((milestone) => {
      const sameMilestone = milestone?.id === milestoneKey || milestone?.title === title || milestone?.name === title;
      return sameMilestone && Boolean(milestone?.unlocked);
    });
  }

  return Boolean(unlocked);
}

function MilestoneCard({ id, title = "Untitled milestone", description = "No description available", unlocked = false }) {
  const progression = useProgression();
  const safeTitle = title || "Untitled milestone";
  const safeDescription = description || "No description available";
  const milestoneKey = getMilestoneKey(safeTitle, id);
  const realUnlocked = isMilestoneUnlocked({
    milestoneKey,
    title: safeTitle,
    unlocked,
    progression
  });
  const statusText = realUnlocked ? "Unlocked" : "Locked";

  return (
    <article
      className={realUnlocked ? "milestone-card unlocked" : "milestone-card locked"}
      aria-label={`${safeTitle} milestone: ${statusText}`}
    >
      <div className="milestone-icon" aria-hidden="true">
        {realUnlocked ? "✓" : "🔒"}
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