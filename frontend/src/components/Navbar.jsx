import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconLogo, IconLogout } from './Icons';

// Top glass navbar used on public pages (Home, Login, Register).
function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  const linkClass = ({ isActive }) =>
    `block rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-500/15 text-teal-300 border border-teal-400/20'
        : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#06070b]/85 backdrop-blur-xl">
      <nav className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/25 bg-gradient-to-br from-teal-500/20 to-emerald-500/10 text-teal-300 shadow-glow">
              <IconLogo className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              DevTrack
            </span>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            <NavLink to="/" end className={linkClass}>
              Home
            </NavLink>

            {user ? (
              <>
                <NavLink to="/dashboard" className={linkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/projects" className={linkClass}>
                  Projects
                </NavLink>
                <NavLink to="/tasks" className={linkClass}>
                  Tasks
                </NavLink>
                <NavLink to="/board" className={linkClass}>
                  Board
                </NavLink>
                <div className="ml-2 flex items-center gap-2.5 border-l border-white/10 pl-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-teal-400/30 bg-teal-500/15 font-mono text-xs font-semibold text-teal-300">
                    {user.name?.charAt(0)?.toUpperCase() || '?'}
                  </span>
                  <span className="max-w-[140px] truncate text-sm font-medium text-slate-200">
                    {user.name}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary !px-3 !py-1.5 !text-xs"
                  >
                    <IconLogout className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Sign In
                </NavLink>
                <NavLink to="/register" className="btn-primary ml-1 !py-2">
                  Get Started
                </NavLink>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/[0.08] hover:text-white md:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {menuOpen && (
          <div className="mt-3 space-y-1.5 border-t border-white/[0.07] pt-3 md:hidden">
            <NavLink to="/" end className={linkClass} onClick={closeMenu}>
              Home
            </NavLink>
            {user ? (
              <>
                <NavLink to="/dashboard" className={linkClass} onClick={closeMenu}>
                  Dashboard
                </NavLink>
                <NavLink to="/projects" className={linkClass} onClick={closeMenu}>
                  Projects
                </NavLink>
                <NavLink to="/tasks" className={linkClass} onClick={closeMenu}>
                  Tasks
                </NavLink>
                <NavLink to="/board" className={linkClass} onClick={closeMenu}>
                  Board
                </NavLink>
                <div className="flex items-center justify-between border-t border-white/[0.07] pt-3">
                  <span className="flex items-center gap-2.5 px-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-teal-400/30 bg-teal-500/15 font-mono text-xs font-semibold text-teal-300">
                      {user.name?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                    <span className="text-sm text-slate-200">{user.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary !px-3 !py-1.5 !text-xs"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass} onClick={closeMenu}>
                  Sign In
                </NavLink>
                <NavLink
                  to="/register"
                  onClick={closeMenu}
                  className="btn-primary w-full"
                >
                  Get Started
                </NavLink>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
