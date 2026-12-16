import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from './Navbar';
import {
  IconCalendar,
  IconCheckSquare,
  IconDashboard,
  IconFolder,
  IconHome,
  IconKanban,
  IconLogo,
  IconLogout,
  IconSearch,
} from './Icons';

function formatHeaderClock(date) {
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const weekday = date.toLocaleDateString([], { weekday: 'short' });
  return `${time}, ${weekday}`;
}

// Authenticated workspace shell: obsidian sidebar + top utility bar + bento canvas.
function WorkspaceShell({ user, logout }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [clock, setClock] = useState(() => formatHeaderClock(new Date()));
  const navigate = useNavigate();

  useEffect(() => {
    const id = setInterval(() => setClock(formatHeaderClock(new Date())), 30000);
    return () => clearInterval(id);
  }, []);

  const handleLogout = async () => {
    setSidebarOpen(false);
    await logout();
    navigate('/');
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickSearch.trim();
    setSidebarOpen(false);
    navigate(q ? `/tasks?search=${encodeURIComponent(q)}` : '/tasks');
  };

  const navLinkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'border border-teal-400/20 bg-gradient-to-r from-teal-500/20 via-teal-500/5 to-transparent text-white shadow-[inset_2px_0_0_0_#2dd4bf]'
        : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
    }`;

  const closeSidebar = () => setSidebarOpen(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-1 pt-1">
          <Link to="/dashboard" onClick={closeSidebar} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/25 bg-gradient-to-br from-teal-500/20 to-emerald-500/10 text-teal-300 shadow-glow">
              <IconLogo className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              DevTrack
            </span>
          </Link>
          <button
            type="button"
            onClick={closeSidebar}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* MAIN section */}
        <div>
          <p className="mb-2 px-3 font-mono text-[11px] font-medium uppercase tracking-widest text-slate-500">
            Main
          </p>
          <div className="space-y-1">
            <NavLink to="/dashboard" className={navLinkClass} onClick={closeSidebar}>
              <IconDashboard className="h-4 w-4 shrink-0 text-teal-400/90" />
              <span>Overview</span>
            </NavLink>
            <NavLink to="/projects" className={navLinkClass} onClick={closeSidebar}>
              <IconFolder className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-300" />
              <span>Projects</span>
            </NavLink>
            <NavLink to="/tasks" className={navLinkClass} onClick={closeSidebar}>
              <IconCheckSquare className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-300" />
              <span>Tasks</span>
            </NavLink>
            <NavLink to="/board" className={navLinkClass} onClick={closeSidebar}>
              <IconKanban className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-300" />
              <span>Kanban Board</span>
            </NavLink>
          </div>
        </div>

        {/* GENERAL section */}
        <div>
          <p className="mb-2 px-3 font-mono text-[11px] font-medium uppercase tracking-widest text-slate-500">
            General
          </p>
          <div className="space-y-1">
            <NavLink to="/" end className={navLinkClass} onClick={closeSidebar}>
              <IconHome className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-300" />
              <span>Landing Home</span>
            </NavLink>
          </div>
        </div>
      </div>

      {/* Bottom workspace/account card (inspired by reference bottom card) */}
      <div className="rounded-2xl border border-teal-400/15 bg-gradient-to-br from-teal-500/15 via-[#0d141d] to-[#0a0d14] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-teal-400/35 bg-teal-500/20 font-mono text-sm font-semibold text-teal-200">
            {user?.name?.charAt(0)?.toUpperCase() || '?'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <p className="truncate font-mono text-[11px] text-slate-400">{user?.email}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Session active
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.12] hover:text-white"
          >
            <IconLogout className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-200 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/[0.07] bg-[#080a0f]/95 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar backdrop + drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={closeSidebar}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-white/10 bg-[#080a0f]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top utility bar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#06070b]/80 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/[0.08] hover:text-white lg:hidden"
                aria-label="Open navigation menu"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <Link
                to="/board"
                className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-teal-400/30 hover:text-white sm:inline-flex"
              >
                <IconKanban className="h-3.5 w-3.5 text-teal-400" />
                Kanban Board
              </Link>

              <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono text-xs text-slate-400 md:inline-flex">
                <IconCalendar className="h-3.5 w-3.5 text-slate-400" />
                {clock}
              </span>
            </div>

            <div className="flex flex-1 items-center justify-end gap-3">
              <form onSubmit={handleQuickSearch} className="relative w-full max-w-xs">
                <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search tasks and press Enter…"
                  aria-label="Quick search tasks"
                  className="w-full rounded-full border border-white/10 bg-[#0d1018] py-1.5 pl-9 pr-4 text-xs text-slate-200 placeholder-slate-500 transition-all focus:border-teal-400/40 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </form>

              <span
                title={user?.name}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-teal-400/30 bg-teal-500/15 font-mono text-xs font-semibold text-teal-200"
              >
                {user?.name?.charAt(0)?.toUpperCase() || '?'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// Chooses between the top-nav shell (public routes) and sidebar workspace shell.
function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isPublicPage =
    location.pathname === '/' ||
    location.pathname === '/login' ||
    location.pathname === '/register';

  if (user && !isPublicPage) {
    return <WorkspaceShell user={user} logout={logout} />;
  }

  return (
    <div className="min-h-screen text-slate-200">
      <Navbar />
      <main className="py-8 sm:py-12">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
