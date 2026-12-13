const CLASS_BY_STATUS = {
  Idea: 'badge-idea',
  Testing: 'badge-testing',
  'In use': 'badge-inuse',
  Rejected: 'badge-rejected',
}

export default function StatusBadge({ status }) {
  return <span className={`badge ${CLASS_BY_STATUS[status] ?? ''}`}>{status}</span>
}
