const COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${COLORS[status] || ''}`}>{status}</span>;
}