import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  BookOpen,
  LayoutDashboard,
  Sun,
  Moon,
  Bell,
  BellOff,
  CheckCheck,
  Trash2,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';
import { useNotifications } from '../hooks/useNotifications';
import { getUserInitials, formatRelativeTime } from '../utils/formatters';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

type ActiveDropdown = 'notifications' | 'account' | 'mobile' | null;

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const { notifications, unreadCount, isLoading, markAsRead, clearAll } =
    useNotifications(isAuthenticated);

  const [openMenu, setOpenMenu] = useState<ActiveDropdown>(null);
  const [avatarLoadError, setAvatarLoadError] = useState<boolean>(false);

  const navContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.avatar_url]);

  useEffect(() => {
    setOpenMenu(null);
  }, [location.pathname]);

  useEffect(() => {
    if (!openMenu) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        navContainerRef.current &&
        !navContainerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const navItems: NavItem[] = !isAuthenticated
    ? [{ label: 'Explore Courses', to: '/courses', icon: Compass }]
    : user?.role === 'admin'
      ? [
          { label: 'Admin Studio', to: '/admin', icon: LayoutDashboard },
          { label: 'Explore Courses', to: '/courses', icon: Compass },
        ]
      : [
          { label: 'Explore Courses', to: '/courses', icon: Compass },
          { label: 'My Learning', to: '/my-learning', icon: BookOpen },
        ];

  const brandDestination = !isAuthenticated
    ? '/'
    : user?.role === 'admin'
      ? '/admin'
      : '/courses';

  const handleToggleMenu = (target: Exclude<ActiveDropdown, null>) => {
    setOpenMenu((prev) => (prev === target ? null : target));
  };

  const handleLogout = () => {
    setOpenMenu(null);
    logout();
    navigate('/login', { replace: true });
  };

  const handleNotificationClick = (courseId: number | null) => {
    setOpenMenu(null);
    if (courseId) {
      navigate(`/courses/${courseId}`);
    }
  };

  const showAvatarImage = Boolean(user?.avatar_url && !avatarLoadError);
  const initials = getUserInitials(user?.name);
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'User';
  const isAdmin = user?.role === 'admin';

  return (
    <header
      ref={navContainerRef}
      className="sticky top-0 z-40 h-16 border-b border-zinc-200 bg-white/80 backdrop-blur-md transition-colors dark:border-zinc-800 dark:bg-zinc-950/80"
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            to={brandDestination}
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-500"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-xs dark:bg-indigo-500">
              E
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              EduSpace
            </span>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors',
                    isActive
                      ? 'bg-zinc-100 font-medium text-zinc-950 dark:bg-zinc-800/80 dark:text-zinc-50'
                      : 'text-zinc-600 hover:bg-zinc-100/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/40 dark:hover:text-zinc-50',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => void toggleTheme()}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:focus-visible:ring-indigo-500"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>

          {!isAuthenticated ? (
            <>
              <div className="hidden h-5 w-px bg-zinc-200 sm:block dark:bg-zinc-800" />
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="inline-flex h-9 whitespace-nowrap items-center rounded-lg px-3.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-9 whitespace-nowrap items-center rounded-lg bg-zinc-900 px-3.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  Get Started
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => handleToggleMenu('notifications')}
                  aria-label="Notifications"
                  aria-expanded={openMenu === 'notifications'}
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:focus-visible:ring-indigo-500"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold leading-none text-white tabular-nums ring-2 ring-white dark:bg-indigo-500 dark:ring-zinc-950">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {openMenu === 'notifications' && (
                  <div
                    role="dialog"
                    aria-label="Notifications panel"
                    className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg sm:w-96 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                          Notifications
                        </h3>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 tabular-nums dark:bg-indigo-950/60 dark:text-indigo-300">
                            {unreadCount} new
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markAsRead()}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                          >
                            <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Mark all read</span>
                          </button>
                        )}
                        {notifications.length > 0 && (
                          <button
                            type="button"
                            onClick={() => void clearAll()}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Clear</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {isLoading ? (
                        <div className="space-y-3 p-4">
                          {[0, 1, 2].map((idx) => (
                            <div key={idx} className="flex items-start gap-3 animate-pulse">
                              <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                              <div className="flex-1 space-y-2">
                                <div className="h-3 w-4/5 rounded bg-zinc-200 dark:bg-zinc-800" />
                                <div className="h-2.5 w-1/3 rounded bg-zinc-100 dark:bg-zinc-800/60" />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500">
                            <BellOff className="h-4 w-4" strokeWidth={1.75} />
                          </div>
                          <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
                            You&apos;re all caught up
                          </p>
                          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                            New course updates and lesson alerts will appear here.
                          </p>
                        </div>
                      ) : (
                        notifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNotificationClick(item.course_id)}
                            className={[
                              'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors',
                              !item.is_read
                                ? 'bg-indigo-50/50 hover:bg-indigo-50/80 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/35'
                                : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40',
                            ].join(' ')}
                          >
                            <span
                              className={[
                                'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                                !item.is_read
                                  ? 'bg-indigo-600 dark:bg-indigo-400'
                                  : 'bg-transparent',
                              ].join(' ')}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm leading-snug text-zinc-900 dark:text-zinc-100">
                                {item.message}
                              </p>
                              <p className="mt-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                {formatRelativeTime(item.created_at)}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden h-5 w-px bg-zinc-200 sm:block dark:bg-zinc-800" />

              <div className="relative">
                <button
                  type="button"
                  onClick={() => handleToggleMenu('account')}
                  aria-label="Account menu"
                  aria-expanded={openMenu === 'account'}
                  className="flex shrink-0 items-center gap-2 rounded-lg border border-transparent px-1.5 py-1 transition-colors hover:border-zinc-200 hover:bg-zinc-100/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:hover:border-zinc-800 dark:hover:bg-zinc-900 dark:focus-visible:ring-indigo-500"
                >
                  {showAvatarImage ? (
                    <img
                      src={user?.avatar_url}
                      alt={user?.name || 'User avatar'}
                      onError={() => setAvatarLoadError(true)}
                      className="h-8 w-8 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-zinc-800"
                    />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                      {initials}
                    </span>
                  )}

                  <div className="hidden items-center gap-2 sm:flex">
                    <span className="whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {firstName}
                    </span>
                    <span
                      className={
                        isAdmin
                          ? 'shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-indigo-700 uppercase dark:border-indigo-800/80 dark:bg-indigo-950/70 dark:text-indigo-300'
                          : 'shrink-0 rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[10px] font-medium tracking-wider text-zinc-600 uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                      }
                    >
                      {isAdmin ? 'ADMIN' : 'STUDENT'}
                    </span>
                    <ChevronDown
                      className={[
                        'h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-150',
                        openMenu === 'account' ? 'rotate-180' : '',
                      ].join(' ')}
                      strokeWidth={1.75}
                    />
                  </div>
                </button>

                {openMenu === 'account' && (
                  <div
                    role="menu"
                    aria-label="Account options"
                    className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                          {user?.name}
                        </p>
                        <span
                          className={
                            isAdmin
                              ? 'shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-indigo-700 uppercase dark:border-indigo-800/80 dark:bg-indigo-950/70 dark:text-indigo-300'
                              : 'shrink-0 rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[10px] font-medium tracking-wider text-zinc-600 uppercase dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-400'
                          }
                        >
                          {isAdmin ? 'ADMIN' : 'STUDENT'}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {user?.email}
                      </p>
                    </div>

                    <div className="p-1.5">
                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                      >
                        <UserIcon className="h-4 w-4 text-zinc-500 dark:text-zinc-400" strokeWidth={1.75} />
                        <span>Profile Settings</span>
                      </Link>
                    </div>

                    <div className="border-t border-zinc-200 p-1.5 dark:border-zinc-800">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-700 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={1.75} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => handleToggleMenu('mobile')}
            aria-label="Toggle navigation menu"
            aria-expanded={openMenu === 'mobile'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 md:hidden dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
          >
            {openMenu === 'mobile' ? (
              <X className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {openMenu === 'mobile' && (
        <div className="border-b border-zinc-200 bg-white px-4 pb-4 pt-2 shadow-lg md:hidden dark:border-zinc-800 dark:bg-zinc-950">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {navItems.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpenMenu(null)}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-zinc-100 font-medium text-zinc-950 dark:bg-zinc-800/80 dark:text-zinc-50'
                      : 'text-zinc-600 hover:bg-zinc-100/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/40 dark:hover:text-zinc-50',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {!isAuthenticated && (
            <div className="mt-3 flex flex-col gap-2 border-t border-zinc-200 pt-3 sm:hidden dark:border-zinc-800">
              <Link
                to="/login"
                onClick={() => setOpenMenu(null)}
                className="flex h-9 items-center justify-center rounded-lg border border-zinc-200 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setOpenMenu(null)}
                className="flex h-9 items-center justify-center rounded-lg bg-zinc-900 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;