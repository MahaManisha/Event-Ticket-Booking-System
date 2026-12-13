import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Ticket, Menu, X, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navClass = (active) =>
    `text-sm font-medium transition-colors ${
      active ? 'text-[#D94E28]' : 'text-[#1C1B1A] hover:text-[#D94E28]'
    }`;

  const isHome = pathname === '/';
  const isExplore = pathname === '/events' || pathname.startsWith('/events/');
  const isBookings = pathname === '/my-bookings';
  const isAdminDashboard = pathname === '/admin';
  const isAdminEvents = pathname === '/admin/events' || pathname.startsWith('/admin/events/');
  const isAdminUser = isAuthenticated && user?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur border-b border-[#E8E3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to={isAdminUser ? '/admin' : '/'} className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-[#D94E28] text-white flex items-center justify-center shadow-sm group-hover:bg-[#B83D1B] transition-colors">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-[#1C1B1A] block leading-none">
              Eventora
            </span>
            <span className="text-[10px] tracking-widest uppercase text-[#6B6762]">
              Discover. Experience. Remember.
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7">
          {isAdminUser ? (
            <>
              <Link
                to="/admin"
                aria-current={isAdminDashboard ? 'page' : undefined}
                className={navClass(isAdminDashboard)}
              >
                Admin Dashboard
              </Link>
              <Link
                to="/admin/events"
                aria-current={isAdminEvents ? 'page' : undefined}
                className={navClass(isAdminEvents)}
              >
                Manage Events
              </Link>
              <Link
                to="/admin/events/create"
                className={navClass(pathname === '/admin/events/create')}
              >
                Create Event
              </Link>
              <Link
                to="/admin/users"
                aria-current={pathname === '/admin/users' ? 'page' : undefined}
                className={navClass(pathname === '/admin/users')}
              >
                Manage Users
              </Link>
            </>
          ) : (
            <>
              <Link to="/" aria-current={isHome ? 'page' : undefined} className={navClass(isHome)}>
                Home
              </Link>
              <Link
                to="/events"
                aria-current={isExplore ? 'page' : undefined}
                className={navClass(isExplore)}
              >
                Explore Events
              </Link>
              {isAuthenticated && (
                <Link
                  to="/my-bookings"
                  aria-current={isBookings ? 'page' : undefined}
                  className={navClass(isBookings)}
                >
                  My Bookings
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Desktop Auth */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E8E3DC] text-sm font-medium text-[#1C1B1A]">
                <UserIcon className="w-4 h-4 text-[#D94E28]" />
                <span>{user?.name}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium text-[#6B6762] hover:text-[#1C1B1A] hover:bg-[#E8E3DC]/50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#1C1B1A] hover:bg-[#E8E3DC]/50 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#D94E28] text-white hover:bg-[#B83D1B] transition-colors shadow-sm"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-lg text-[#1C1B1A] hover:bg-[#E8E3DC]/50"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8E3DC] bg-white px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-[#1C1B1A]"
          >
            Home
          </Link>
          <Link
            to="/events"
            onClick={() => setMobileOpen(false)}
            className={`block py-2 text-sm font-medium ${isExplore ? 'text-[#D94E28]' : 'text-[#1C1B1A]'}`}
          >
            Explore Events
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to="/my-bookings"
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-[#1C1B1A]"
              >
                My Bookings
              </Link>
              <div className="pt-2 border-t border-[#E8E3DC] flex items-center justify-between">
                <span className="text-sm font-medium text-[#1C1B1A]">{user?.name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D94E28]"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="pt-2 border-t border-[#E8E3DC] flex gap-3">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-lg border border-[#E8E3DC] text-sm font-medium"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-lg bg-[#D94E28] text-white text-sm font-medium"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
