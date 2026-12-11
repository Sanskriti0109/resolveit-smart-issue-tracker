import { STATUS_STYLES, PRIORITY_STYLES } from '../utils/constants';

const base = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset';

export function StatusBadge({ status }) {
  return <span className={`${base} ${STATUS_STYLES[status]}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span className={`${base} ${style.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {priority}
    </span>
  );
}
