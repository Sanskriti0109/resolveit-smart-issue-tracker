import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, SearchX, Inbox } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import api, { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import SearchFilter from '../components/SearchFilter';
import IssueTable from '../components/IssueTable';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { SkeletonRows } from '../components/LoadingSpinner';
import { ConfirmModal } from '../components/Modal';

const NO_FILTERS = { search: '', status: '', priority: '', category: '' };

// "My Issues" for users, "All Issues" (with reporter column and delete) for admins.
export default function IssuesPage({ admin = false }) {
  const toast = useToast();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const search = useDebounce(filters.search);
  const { data, loading, error, reload } = useFetch('/issues', { ...filters, search, page, limit: 8 });
  const filtersActive = Object.values(filters).some(Boolean);

  const changeFilters = (next) => {
    setFilters(next);
    setPage(1);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/issues/${toDelete._id}`);
      toast.success('Issue deleted');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{admin ? 'All Issues' : 'My Issues'}</h1>
          <p className="text-sm text-slate-500">
            {admin ? 'Search, filter and manage every reported issue.' : 'Issues you reported or that are assigned to you.'}
          </p>
        </div>
        <Link to="/issues/new" className="btn-primary"><Plus className="h-4 w-4" /> Create Issue</Link>
      </div>

      <div className="card overflow-hidden">
        <SearchFilter filters={filters} onChange={changeFilters} />
        <div className="border-t border-slate-200">
          {loading ? (
            <SkeletonRows />
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-600">{error}</p>
              <button className="btn-secondary mt-4" onClick={reload}>Try again</button>
            </div>
          ) : data.issues.length === 0 ? (
            filtersActive ? (
              <EmptyState icon={SearchX} title="No matching issues" description="Try changing or clearing your filters." />
            ) : (
              <EmptyState
                icon={Inbox}
                title="No issues yet"
                description="When an issue is reported it will show up here."
                action={<Link to="/issues/new" className="btn-primary"><Plus className="h-4 w-4" /> Create Issue</Link>}
              />
            )
          ) : (
            <IssueTable issues={data.issues} showReporter={admin} onDelete={admin ? setToDelete : undefined} />
          )}
        </div>
        {data && <Pagination pagination={data.pagination} onPage={setPage} />}
      </div>

      <ConfirmModal
        open={!!toDelete}
        title="Delete this issue?"
        message={`"${toDelete?.title}" and its comments will be permanently deleted. This cannot be undone.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
