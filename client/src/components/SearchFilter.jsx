import { Search, X } from 'lucide-react';
import { STATUSES, PRIORITIES, CATEGORIES } from '../utils/constants';

function Select({ label, value, options, onChange }) {
  return (
    <select aria-label={label} className="input sm:w-40" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All {label.toLowerCase()}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

// filters = { search, status, priority, category }
export default function SearchFilter({ filters, onChange }) {
  const set = (key) => (value) => onChange({ ...filters, [key]: value });
  const active = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative flex-1 sm:min-w-56">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="search"
          aria-label="Search issues by title"
          placeholder="Search by title..."
          className="input pl-9"
          value={filters.search}
          onChange={(e) => set('search')(e.target.value)}
        />
      </div>
      <Select label="Statuses" value={filters.status} options={STATUSES} onChange={set('status')} />
      <Select label="Priorities" value={filters.priority} options={PRIORITIES} onChange={set('priority')} />
      <Select label="Categories" value={filters.category} options={CATEGORIES} onChange={set('category')} />
      {active && (
        <button className="btn-secondary" onClick={() => onChange({ search: '', status: '', priority: '', category: '' })}>
          <X className="h-4 w-4" /> Clear
        </button>
      )}
    </div>
  );
}
