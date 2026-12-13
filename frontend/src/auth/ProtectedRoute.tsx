import { Navigate, Outlet } from 'react-router';
import { useAuth } from './AuthContext';

/**
 * Wraps pages that need a logged-in user (and optionally an admin).
 * While a stored token is being checked we show a spinner instead of
 * bouncing the user to the login page by mistake.
 */
export function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user, restoring } = useAuth();

  if (restoring) {
    return <p className="p-8 text-center text-slate-500">Loading…</p>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/events" replace />;
  return <Outlet />;
}
