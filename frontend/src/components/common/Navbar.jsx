import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Bell,
  Compass,
  Home,
  Menu,
  PlusCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import Logo from './Logo';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/browse', label: 'Browse Items' },
  { to: '/report-lost', label: 'Report Lost' },
  { to: '/report-found', label: 'Report Found' },
  { to: '/my-reports', label: 'My Reports' },
  { to: '/matches', label: 'Matches' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/admin', label: 'Review Queue' },
];

const MOBILE_TAB_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/browse', label: 'Browse', icon: Search },
  { to: '/report-lost', label: 'Lost', icon: Compass },
  { to: '/report-found', label: 'Found', icon: PlusCircle },
  { to: '/matches', label: 'Matches', icon: Sparkles },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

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
            {NAV_ITEMS.map((item) => (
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
            <Link
              to="/notifications"
              title="Notifications"
              className="rounded-lg border border-slate-700 bg-[#1F2937] p-2 text-slate-300 transition hover:border-[#22D3EE]/50 hover:text-white"
            >
              <Bell className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="rounded-lg border border-slate-700 bg-[#1F2937] p-2 text-slate-200"
            >
              <Bell className="h-4 w-4" />
            </Link>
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
              {NAV_ITEMS.map((item) => (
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
          </div>
        )}
      </header>

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-800 bg-[#111827]/95 px-1 py-1.5 backdrop-blur-md lg:hidden"
      >
        {MOBILE_TAB_ITEMS.map(({ to, label, icon: Icon }) => (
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
