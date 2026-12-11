import { Link } from 'react-router-dom';
import { ListChecks, CircleDot, Clock, CheckCircle2, AlertTriangle, Timer, Plus, FileText } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import IssueTable from '../components/IssueTable';
import EmptyState from '../components/EmptyState';
import { PageSpinner } from '../components/LoadingSpinner';
import { STATUS_COLORS, PRIORITY_COLORS } from '../utils/constants';
import { formatDuration } from '../utils/format';

const toChartData = (map) => Object.entries(map).map(([name, value]) => ({ name, value }));

// One dashboard for both roles: admins see all issues, users see their own (decided by the server)
export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const { data, loading, error, reload } = useFetch(isAdmin ? '/admin/analytics' : '/issues/stats');

  if (loading) return <PageSpinner />;
  if (error)
    return (
      <div className="card p-6 text-center">
        <p className="text-red-600">{error}</p>
        <button className="btn-secondary mt-4" onClick={reload}>Try again</button>
      </div>
    );

  const statusData = toChartData(data.byStatus);
  const priorityData = toChartData(data.byPriority);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user.name.split(' ')[0]}</h1>
          <p className="text-sm text-slate-500">
            {isAdmin ? 'Overview of every reported issue.' : 'Here is how your issues are doing.'}
          </p>
        </div>
        <Link to="/issues/new" className="btn-primary"><Plus className="h-4 w-4" /> Create Issue</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard icon={ListChecks} label="Total issues" value={data.total} />
        <StatCard icon={CircleDot} label="Open" value={data.open} tone="blue" />
        <StatCard icon={Clock} label="In progress" value={data.inProgress} tone="amber" />
        <StatCard icon={CheckCircle2} label="Resolved" value={data.resolved} tone="emerald" />
        <StatCard icon={AlertTriangle} label="Critical priority" value={data.critical} tone="red" />
        <StatCard icon={Timer} label="Avg. resolution time" value={formatDuration(data.resolved ? data.avgResolutionTime : null)} tone="slate" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5" aria-label="Status distribution">
          <h2 className="mb-4 font-semibold text-slate-900">Status distribution</h2>
          {data.total === 0 ? (
            <EmptyState icon={FileText} title="No data yet" description="Charts appear once issues are reported." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                    {statusData.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card p-5" aria-label="Priority distribution">
          <h2 className="mb-4 font-semibold text-slate-900">Priority distribution</h2>
          {data.total === 0 ? (
            <EmptyState icon={FileText} title="No data yet" description="Charts appear once issues are reported." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {priorityData.map((d) => <Cell key={d.name} fill={PRIORITY_COLORS[d.name]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="card overflow-hidden" aria-label="Recent issues">
        <div className="flex items-center justify-between p-5">
          <h2 className="font-semibold text-slate-900">Recent issues</h2>
          <Link to={isAdmin ? '/admin/issues' : '/issues'} className="text-sm font-medium text-indigo-600 hover:underline">View all</Link>
        </div>
        {data.recent.length === 0 ? (
          <EmptyState
            title="No issues yet"
            description="Report your first issue to start tracking it."
            action={<Link to="/issues/new" className="btn-primary"><Plus className="h-4 w-4" /> Create Issue</Link>}
          />
        ) : (
          <IssueTable issues={data.recent} showReporter={isAdmin} />
        )}
      </section>
    </div>
  );
}
