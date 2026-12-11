import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Send, MessageSquare } from 'lucide-react';
import api, { errorMessage } from '../services/api';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { ConfirmModal } from '../components/Modal';
import EmptyState from '../components/EmptyState';
import LoadingSpinner, { PageSpinner } from '../components/LoadingSpinner';
import { STATUSES, PRIORITIES } from '../utils/constants';
import { formatDate, formatDuration } from '../utils/format';

function Meta({ label, children }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}

// Admin-only: change status, priority and assignee. Each change is its own PATCH request.
function AdminControls({ issue, onChange }) {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/admin/users', { params: { limit: 100 } }).then((res) => setUsers(res.data.data.users)).catch(() => {});
  }, []);

  const patch = async (path, body, message) => {
    setBusy(true);
    try {
      const res = await api.patch(`/admin/issues/${issue._id}/${path}`, body);
      onChange(res.data.data.issue);
      toast.success(message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card p-5" aria-label="Admin actions">
      <h2 className="mb-4 font-semibold text-slate-900">Admin actions</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="admin-status" className="label">Status</label>
          <select id="admin-status" className="input" disabled={busy} value={issue.status}
            onChange={(e) => patch('status', { status: e.target.value }, 'Status updated')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="admin-priority" className="label">Priority</label>
          <select id="admin-priority" className="input" disabled={busy} value={issue.priority}
            onChange={(e) => patch('priority', { priority: e.target.value }, 'Priority updated')}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="admin-assignee" className="label">Assigned to</label>
          <select id="admin-assignee" className="input" disabled={busy} value={issue.assignedTo?._id ?? ''}
            onChange={(e) => patch('assign', { assignedTo: e.target.value || null }, 'Assignment updated')}>
            <option value="">Unassigned</option>
            {users.map((u) => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
          </select>
        </div>
      </div>
    </section>
  );
}

export default function IssueDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isAdmin } = useAuth();
  const { data, loading, error } = useFetch(`/issues/${id}`);

  const [issue, setIssue] = useState(null);
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (data) setIssue(data.issue);
  }, [data]);

  if (loading || (!issue && !error)) return <PageSpinner />;
  if (error)
    return (
      <div className="card p-6 text-center">
        <p className="text-red-600">{error}</p>
        <Link to="/issues" className="btn-secondary mt-4">Back to issues</Link>
      </div>
    );

  const isCreator = issue.createdBy?._id === user._id;
  const canEdit = isCreator && issue.status === 'Open';
  const canDelete = isAdmin || canEdit;

  // Admin PATCH responses don't include comment author names, so keep the comments we already have
  const applyUpdate = (updated) => setIssue((prev) => ({ ...updated, comments: prev.comments }));

  const addComment = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setPosting(true);
    try {
      const res = await api.post(`/issues/${id}/comments`, { message });
      setIssue((prev) => ({ ...prev, comments: [...prev.comments, res.data.data.comment] }));
      setMessage('');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/issues/${id}`);
      toast.success('Issue deleted');
      navigate(isAdmin ? '/admin/issues' : '/issues', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <section className="card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{issue.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={issue.status} />
              <PriorityBadge priority={issue.priority} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{issue.category}</span>
            </div>
          </div>
          {(canEdit || canDelete) && (
            <div className="flex gap-2">
              {canEdit && (
                <Link to={`/issues/${id}/edit`} className="btn-secondary"><Pencil className="h-4 w-4" /> Edit</Link>
              )}
              {canDelete && (
                <button className="btn-danger" onClick={() => setConfirmOpen(true)}><Trash2 className="h-4 w-4" /> Delete</button>
              )}
            </div>
          )}
        </div>

        <p className="mt-6 whitespace-pre-wrap text-slate-700">{issue.description}</p>

        <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-3">
          <Meta label="Reported by">{issue.createdBy?.name}</Meta>
          <Meta label="Assigned to">{issue.assignedTo?.name ?? 'Unassigned'}</Meta>
          <Meta label="Created">{formatDate(issue.createdAt)}</Meta>
          <Meta label="Last updated">{formatDate(issue.updatedAt)}</Meta>
          <Meta label="Resolved">{formatDate(issue.resolvedAt)}</Meta>
          <Meta label="Resolution time">{formatDuration(issue.resolutionTime)}</Meta>
        </dl>
      </section>

      {isAdmin && <AdminControls issue={issue} onChange={applyUpdate} />}

      <section className="card p-6" aria-label="Comments">
        <h2 className="mb-4 font-semibold text-slate-900">Discussion ({issue.comments.length})</h2>
        {issue.comments.length === 0 ? (
          <EmptyState icon={MessageSquare} title="No comments yet" description="Start the conversation below." />
        ) : (
          <ul className="space-y-4">
            {issue.comments.map((c) => (
              <li key={c._id} className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700" aria-hidden="true">
                  {c.author?.name?.charAt(0).toUpperCase() ?? '?'}
                </div>
                <div className="flex-1 rounded-xl bg-slate-50 px-4 py-3">
                  <p className="text-sm">
                    <span className="font-semibold text-slate-900">{c.author?.name ?? 'Unknown'}</span>
                    <span className="ml-2 text-xs text-slate-500">{formatDate(c.createdAt)}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{c.message}</p>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={addComment} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="comment" className="sr-only">Add a comment</label>
          <textarea id="comment" rows={2} maxLength={1000} className="input flex-1" placeholder="Write a comment..."
            value={message} onChange={(e) => setMessage(e.target.value)} />
          <button type="submit" className="btn-primary self-end" disabled={posting || !message.trim()}>
            {posting ? <LoadingSpinner className="h-4 w-4" /> : <Send className="h-4 w-4" />} Post
          </button>
        </form>
      </section>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this issue?"
        message="This issue and all of its comments will be permanently deleted. This cannot be undone."
        loading={deleting}
        onConfirm={remove}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
