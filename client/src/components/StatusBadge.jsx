/** A coloured label for one of the five application statuses. */
export const STATUSES = ["applied", "interview", "offer", "rejected", "withdrawn"];

export const STATUS_LABELS = {
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status] || status}</span>;
}
