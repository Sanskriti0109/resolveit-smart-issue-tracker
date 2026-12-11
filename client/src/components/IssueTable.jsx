import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { StatusBadge, PriorityBadge } from './Badges';
import { formatShortDate } from '../utils/format';

// Used on the dashboard, My Issues and the admin issue list.
// showReporter adds the reporter column; onDelete (optional) adds a delete button.
export default function IssueTable({ issues, showReporter = false, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Issue</th>
            <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Category</th>
            <th scope="col" className="px-4 py-3 font-medium">Priority</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            {showReporter && <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Reporter</th>}
            <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Assigned to</th>
            <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Created</th>
            {onDelete && <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {issues.map((issue) => (
            <tr key={issue._id} className="hover:bg-slate-50">
              <td className="max-w-xs px-4 py-3">
                <Link to={`/issues/${issue._id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                  <span className="line-clamp-1">{issue.title}</span>
                </Link>
              </td>
              <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{issue.category}</td>
              <td className="px-4 py-3"><PriorityBadge priority={issue.priority} /></td>
              <td className="px-4 py-3"><StatusBadge status={issue.status} /></td>
              {showReporter && (
                <td className="hidden px-4 py-3 text-slate-600 lg:table-cell">{issue.createdBy?.name ?? '-'}</td>
              )}
              <td className="hidden px-4 py-3 text-slate-600 lg:table-cell">{issue.assignedTo?.name ?? 'Unassigned'}</td>
              <td className="hidden px-4 py-3 text-slate-500 sm:table-cell">{formatShortDate(issue.createdAt)}</td>
              {onDelete && (
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onDelete(issue)}
                    aria-label={`Delete ${issue.title}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
