import { useState } from 'react';
import { Users } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { SkeletonRows } from '../components/LoadingSpinner';
import { formatShortDate } from '../utils/format';

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch('/admin/users', { page, limit: 10 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users</h1>
        <p className="text-sm text-slate-500">Everyone registered on ResolveIt.</p>
      </div>
      <div className="card overflow-hidden">
        {loading ? (
          <SkeletonRows />
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-red-600">{error}</p>
            <button className="btn-secondary mt-4" onClick={reload}>Try again</button>
          </div>
        ) : data.users.length === 0 ? (
          <EmptyState icon={Users} title="No users yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Email</th>
                  <th scope="col" className="px-4 py-3 font-medium">Role</th>
                  <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${
                        u.role === 'admin' ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' : 'bg-slate-100 text-slate-700 ring-slate-500/20'
                      }`}>{u.role}</span>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-500 sm:table-cell">{formatShortDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination pagination={data.pagination} onPage={setPage} />}
      </div>
    </div>
  );
}
