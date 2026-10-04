const MAP = {
  pending: ["badge-amber", "Pending"],
  responses_received: ["badge-blue", "Responses Received"],
  completed: ["badge-green", "Completed"],
  available: ["badge-green", "Available"],
  unavailable: ["badge-red", "Unavailable"]
};

export default function StatusBadge({ status, children }) {
  const [cls, text] = MAP[status] || ["badge-gray", status];
  return <span className={`badge ${cls}`}>{children || text}</span>;
}
