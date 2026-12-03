import { Status, STATUS_LABELS } from "../lib/types";

export default function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge status-${status}`}>{STATUS_LABELS[status]}</span>;
}
