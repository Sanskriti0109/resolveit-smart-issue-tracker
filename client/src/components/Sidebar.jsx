import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ListChecks, PlusCircle, Users, ShieldCheck, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const userLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/issues', label: 'My Issues', icon: ListChecks },
  { to: '/issues/new', label: 'Report Issue', icon: PlusCircle },
];
const adminLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/issues', label: 'All Issues', icon: ShieldCheck },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/issues/new', label: 'Report Issue', icon: PlusCircle },
];

export default function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth();
  const links = isAdmin ? adminLinks : userLinks;

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-900 text-slate-300 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2 text-lg font-bold text-white">
            <span className="rounded-lg bg-indigo-600 p-1.5"><CheckCircle2 className="h-5 w-5" /></span>
            ResolveIt
          </div>
          <button className="lg:hidden" onClick={onClose} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-indigo-600 text-white' : 'hover:bg-navy-700 hover:text-white'
                }`
              }
            >
              <Icon className="h-5 w-5" /> {label}
            </NavLink>
          ))}
        </nav>
        <p className="px-6 py-4 text-xs text-slate-500">Report. Track. Resolve.</p>
      </aside>
    </>
  );
}
