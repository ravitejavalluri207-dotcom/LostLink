import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  Home,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/browse', label: 'Browse Items' },
    { to: '/report-lost', label: 'Report Lost' },
    { to: '/report-found', label: 'Report Found' },
    ...(isAuthenticated ? [{ to: '/my-reports', label: 'My Reports' }] : []),
    { to: '/matches', label: 'Matches' },
    { to: '/dashboard', label: 'Dashboard' },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  const mobileTabItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/browse', label: 'Browse', icon: Search },
    { to: '/report-lost', label: 'Lost', icon: Compass },
    { to: '/report-found', label: 'Found', icon: PlusCircle },
    { to: '/matches', label: 'Matches', icon: Sparkles },
  ];

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#111827]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <Logo size={34} />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#7557F6]/20 text-[#F8FAFC] ring-1 ring-[#7557F6]/50'
                      : 'text-slate-300 hover:bg-[#1F2937] hover:text-[#F8FAFC]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/notifications"
                  title="Notifications"
                  className="rounded-lg border border-slate-700 bg-[#1F2937] p-2 text-slate-300 transition hover:border-[#22D3EE]/50 hover:text-white"
                >
                  <Bell className="h-4 w-4" />
                </Link>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#1F2937] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#7557F6]"
                >
                  {isAdmin ? (
                    <Shield className="h-3.5 w-3.5 text-[#22D3EE]" />
                  ) : (
                    <User className="h-3.5 w-3.5 text-[#7557F6]" />
                  )}
                  <span className="max-w-[110px] truncate">{user.displayName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="rounded-lg border border-slate-700 bg-[#1F2937] p-2 text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-lg bg-[#7557F6] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#7557F6]/30 transition hover:bg-[#6446e5]"
              >
                Sign In
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            {isAuthenticated ? (
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="rounded-lg border border-slate-700 bg-[#1F2937] p-2 text-slate-200"
              >
                <Bell className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-lg bg-[#7557F6] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Sign In
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-[#1F2937] p-2 text-slate-200"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-800 bg-[#111827] px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#7557F6]/20 text-[#F8FAFC] ring-1 ring-[#7557F6]/50'
                        : 'text-slate-300 hover:bg-[#1F2937] hover:text-[#F8FAFC]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {isAuthenticated && (
              <div className="mt-3 flex flex-col gap-2 border-t border-slate-800 pt-3">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-slate-700 bg-[#1F2937] px-4 py-2 text-center text-sm font-medium text-slate-200"
                >
                  Profile ({user.displayName})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg bg-rose-500/20 px-4 py-2 text-sm font-semibold text-rose-200"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-800 bg-[#111827]/95 px-1 py-1.5 backdrop-blur-md lg:hidden"
      >
        {mobileTabItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-medium transition ${
                isActive ? 'text-[#22D3EE]' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
