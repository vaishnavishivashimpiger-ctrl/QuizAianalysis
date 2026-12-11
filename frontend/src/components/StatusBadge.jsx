export default function StatusBadge({ status }) {
  const map = {
    completed: { cls: 'badge-success', label: 'Ready' },
    processing: { cls: 'badge-info', label: 'Processing' },
    pending: { cls: 'badge-warning', label: 'Pending' },
    unsupported_scanned: { cls: 'badge-warning', label: 'Scanned PDF (Unsupported)' },
    failed: { cls: 'badge-danger', label: 'Failed' },
    Easy: { cls: 'badge-success', label: 'Easy' },
    Medium: { cls: 'badge-warning', label: 'Medium' },
    Hard: { cls: 'badge-danger', label: 'Hard' },
    High: { cls: 'badge-danger', label: 'High Priority' },
    Low: { cls: 'badge-info', label: 'Low Priority' },
  };

  const config = map[status] || { cls: 'badge-purple', label: status || 'Unknown' };
  return <span className={`badge ${config.cls}`}>{config.label}</span>;
}
