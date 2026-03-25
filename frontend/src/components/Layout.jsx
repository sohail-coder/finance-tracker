import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const nav = [
  { to: '/', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/profile', label: 'Profile' },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-56 bg-sidebar text-white flex flex-col shrink-0">
        <div className="p-4 border-b border-white/10">
          <h1 className="font-semibold text-lg">Finance Tracker</h1>
        </div>
        <nav className="flex-1 p-2">
          {nav.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`block px-4 py-2.5 rounded-lg mb-0.5 transition-colors ${
                location.pathname === to ? 'bg-sidebar-hover' : 'hover:bg-sidebar-hover'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-2 border-t border-white/10">
          <p className="px-4 py-2 text-sm text-gray-300 truncate">{user?.username}</p>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full text-left px-4 py-2 text-sm rounded-lg hover:bg-sidebar-hover"
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="p-6 max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
