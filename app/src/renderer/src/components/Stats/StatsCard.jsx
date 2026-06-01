import "../../styles/stats.css";

function StatsCard({ title, value, description }) {
  return (
    <article className="feature-card stats-card">
      <h3>{title}</h3>
      <p className="stats-card-value">{value}</p>
      {description && <p className="stats-card-description">{description}</p>}
    </article>
  );
}

export default StatsCard;
