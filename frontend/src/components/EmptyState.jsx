export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-icon">
          <Icon size={26} />
        </div>
      )}
      <h3>{title}</h3>
      <p className="text-muted text-sm" style={{ maxWidth: 440 }}>
        {description}
      </p>
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
