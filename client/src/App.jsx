import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import IssuesPage from './pages/IssuesPage';
import IssueForm from './pages/IssueForm';
import IssueDetails from './pages/IssueDetails';
import UsersPage from './pages/UsersPage';

// Logged-in users visiting /login or /register are sent to the dashboard
function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/issues" element={<IssuesPage />} />
          <Route path="/issues/new" element={<IssueForm />} />
          <Route path="/issues/:id" element={<IssueDetails />} />
          <Route path="/issues/:id/edit" element={<IssueForm />} />

          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/admin/issues" element={<IssuesPage admin />} />
            <Route path="/admin/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
