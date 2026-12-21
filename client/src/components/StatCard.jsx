function StatCard({ title, value, description, icon, color }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <p>{title}</p>

        <div className={`stat-icon ${color}`}>{icon}</div>
      </div>

      <h2>{value}</h2>

      <p className="stat-description">{description}</p>
    </div>
  );
}

export default StatCard;
