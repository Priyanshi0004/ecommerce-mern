import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Never redirect while we are still asking /api/auth/me who we are — doing so
  // bounces logged-in users to /login on every hard refresh.
  if (loading) return <Spinner full label="Checking your session…" />;

  // `replace` so the back button doesn't bounce off the guard.
  // `state.from` so login can return you where you were headed.
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  return <Outlet />;
}
