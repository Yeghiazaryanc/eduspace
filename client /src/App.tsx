import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/useAuthStore';
import { useThemeStore } from './store/useThemeStore';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicRoute } from './components/PublicRoute';
import { AdminRoute } from './components/AdminRoute';

const isReactComponent = (value: unknown): value is React.ComponentType =>
  typeof value === 'function' ||
  (typeof value === 'object' && value !== null && '$$typeof' in value);

const lazyPage = (importer: () => Promise<object>, exportName: string) =>
  lazy(async () => {
    const mod = (await importer()) as unknown as Record<string, unknown>;

    const candidate =
      mod.default ??
      mod[exportName] ??
      Object.entries(mod).find(
        ([key, value]) => /^[A-Z]/.test(key) && isReactComponent(value)
      )?.[1];

    if (!isReactComponent(candidate)) {
      throw new Error(
        `Failed to resolve page component "${exportName}". Available exports: ${
          Object.keys(mod).join(', ') || 'none'
        }`
      );
    }

    return { default: candidate };
  });

const Home = lazyPage(() => import('./pages/Home'), 'Home');
const Login = lazyPage(() => import('./pages/Login'), 'Login');
const Register = lazyPage(() => import('./pages/Register'), 'Register');
const ExploreCourses = lazyPage(() => import('./pages/ExploreCourses'), 'ExploreCourses');
const MyLearning = lazyPage(() => import('./pages/MyLearning'), 'MyLearning');
const AdminStudio = lazyPage(() => import('./pages/AdminStudio'), 'AdminStudio');
const CourseDetails = lazyPage(() => import('./pages/CourseDetails'), 'CourseDetails');
const Profile = lazyPage(() => import('./pages/Profile'), 'Profile');

const PageLoader: React.FC = () => (
  <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-zinc-50 dark:bg-zinc-950">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 border-t-indigo-600 dark:border-zinc-800 dark:border-t-indigo-500" />
  </div>
);

const DashboardRedirect: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);

  if (!hasHydrated) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <Navigate to={user?.role === 'admin' ? '/admin' : '/courses'} replace />
  );
};

const NotFound: React.FC = () => (
  <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-zinc-50 px-4 text-center dark:bg-zinc-950">
    <p className="text-xs font-semibold tracking-widest text-indigo-600 uppercase tabular-nums dark:text-indigo-400">
      404
    </p>
    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
      Page not found
    </h1>
    <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
      The page you are looking for does not exist or has been moved.
    </p>
    <Link
      to="/"
      className="mt-6 inline-flex h-9 items-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
    >
      Back to Home
    </Link>
  </div>
);

function App() {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const isDark = theme === 'dark';

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
        <Navbar />

        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: isDark ? '#18181B' : '#FFFFFF',
              color: isDark ? '#FAFAFA' : '#09090B',
              border: `1px solid ${isDark ? '#27272A' : '#E4E4E7'}`,
              borderRadius: '0.75rem',
              fontSize: '0.875rem',
              boxShadow: isDark
                ? '0 10px 15px -3px rgba(0, 0, 0, 0.45)'
                : '0 10px 15px -3px rgba(0, 0, 0, 0.08)',
            },
          }}
        />

        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public / Mixed Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/courses" element={<ExploreCourses />} />

            {/* Auth-Only Public Routes */}
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* Backward-Compatible Redirect */}
            <Route path="/dashboard" element={<DashboardRedirect />} />

            {/* Protected Routes (Student + Admin) */}
            <Route element={<ProtectedRoute />}>
              <Route path="/my-learning" element={<MyLearning />} />
              <Route path="/courses/:id" element={<CourseDetails />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* Admin-Only RBAC Routes */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminStudio />} />
            </Route>

            {/* 404 Fallback */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </BrowserRouter>
  );
}

export default App;