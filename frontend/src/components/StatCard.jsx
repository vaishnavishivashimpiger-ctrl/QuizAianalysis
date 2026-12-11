export default function StatCard({ icon: Icon, label, value, subtext, accentColor }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <div
            className="stat-icon"
            style={accentColor ? { color: accentColor, background: `${accentColor}22` } : undefined}
          >
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {subtext && <span className="text-xs text-muted">{subtext}</span>}
    </div>
  );
}
