import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';

function navClass({ isActive }: { isActive: boolean }) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/15 text-white' : 'text-indigo-100 hover:bg-white/10 hover:text-white'
  }`;
}

/** The page frame: top navigation bar plus the current page underneath. */
export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 shadow">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <NavLink to="/events" className="mr-4 flex items-center gap-2 text-lg font-bold text-white">
            <span aria-hidden="true">🎟️</span> TicketHive
          </NavLink>
          <NavLink to="/events" className={navClass} end>
            Events
          </NavLink>
          <NavLink to="/bookings" className={navClass}>
            My Bookings
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          )}
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-indigo-100 sm:inline">
              {user?.name}
              {user?.role === 'admin' && (
                <span className="ml-2 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-semibold text-amber-900">admin</span>
              )}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white hover:bg-white/20"
            >
              Log out
            </button>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
