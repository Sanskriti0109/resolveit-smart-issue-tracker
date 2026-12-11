export const STATUSES = ['Open', 'In Progress', 'Resolved'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const CATEGORIES = ['Technical', 'Infrastructure', 'Software', 'Hardware', 'Other'];

// Badge styles (Tailwind classes) and chart colours, kept in one place
export const STATUS_STYLES = {
  Open: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  'In Progress': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};
export const PRIORITY_STYLES = {
  Low: { badge: 'bg-slate-100 text-slate-700 ring-slate-500/20', dot: 'bg-slate-400' },
  Medium: { badge: 'bg-sky-50 text-sky-700 ring-sky-600/20', dot: 'bg-sky-500' },
  High: { badge: 'bg-orange-50 text-orange-700 ring-orange-600/20', dot: 'bg-orange-500' },
  Critical: { badge: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500' },
};
export const STATUS_COLORS = { Open: '#3b82f6', 'In Progress': '#f59e0b', Resolved: '#10b981' };
export const PRIORITY_COLORS = { Low: '#94a3b8', Medium: '#0ea5e9', High: '#f97316', Critical: '#ef4444' };
