import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import FormField from '../components/FormField';
import LoadingSpinner, { PageSpinner } from '../components/LoadingSpinner';
import { CATEGORIES, PRIORITIES } from '../utils/constants';

// Create page (/issues/new) and edit page (/issues/:id/edit) share this form
export default function IssueForm() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ title: '', description: '', category: 'Technical', priority: 'Medium' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(editing);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api
      .get(`/issues/${id}`)
      .then((res) => {
        const { title, description, category, priority } = res.data.data.issue;
        setForm({ title, description, category, priority });
      })
      .catch((err) => {
        toast.error(errorMessage(err));
        navigate('/issues', { replace: true });
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (form.title.trim().length < 3) found.title = 'Title must be at least 3 characters';
    if (form.description.trim().length < 10) found.description = 'Please describe the issue (at least 10 characters)';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const res = editing ? await api.put(`/issues/${id}`, form) : await api.post('/issues', form);
      toast.success(editing ? 'Issue updated' : 'Issue reported');
      navigate(`/issues/${res.data.data.issue._id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageSpinner />;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">{editing ? 'Edit issue' : 'Report an issue'}</h1>
      <p className="mb-6 text-sm text-slate-500">Give as much detail as you can so it can be resolved quickly.</p>

      <form onSubmit={handleSubmit} noValidate className="card space-y-5 p-6">
        <FormField label="Title" id="title" name="title" maxLength={120} placeholder="e.g. Printer on floor 2 is offline" value={form.title} onChange={update} error={errors.title} />
        <FormField as="textarea" rows={5} label="Description" id="description" name="description" maxLength={2000} placeholder="What happened? What did you expect?" value={form.description} onChange={update} error={errors.description} />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField as="select" label="Category" id="category" name="category" value={form.category} onChange={update}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </FormField>
          <FormField as="select" label="Priority" id="priority" name="priority" value={form.priority} onChange={update}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </FormField>
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting && <LoadingSpinner className="h-4 w-4" />} {editing ? 'Save changes' : 'Submit issue'}
          </button>
        </div>
      </form>
    </div>
  );
}
