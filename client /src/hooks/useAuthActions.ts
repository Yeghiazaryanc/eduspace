import { useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useAuthStore, type User } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';

export type DemoRoleType = 'student' | 'admin';

interface AuthApiResponse {
  token?: string;
  accessToken?: string;
  user?: User;
  data?: {
    token?: string;
    user?: User;
  };
}

const DEMO_CREDENTIALS: Record<
  DemoRoleType,
  { email: string; password: string; defaultRedirect: string }
> = {
  student: {
    email: 'student@eduspace.dev',
    password: 'DemoStudent123!',
    defaultRedirect: '/my-learning',
  },
  admin: {
    email: 'admin@eduspace.dev',
    password: 'DemoAdmin123!',
    defaultRedirect: '/admin',
  },
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (!error || typeof error !== 'object') return fallback;
  const err = error as {
    response?: { status?: number; data?: { message?: string } };
  };
  if (err.response?.status === 429) {
    return (
      err.response?.data?.message ||
      'Too many requests. Please wait a moment and try again.'
    );
  }
  const msg = err.response?.data?.message;
  return typeof msg === 'string' && msg.trim() ? msg : fallback;
};

export const useAuthActions = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const loginStore = useAuthStore((s) => s.login);
  const setThemeStore = useThemeStore((s) => s.setTheme);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<DemoRoleType | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resolveRedirectTarget = useCallback(
    (userRole: 'student' | 'admin'): string => {
      const stateFrom = (location.state as { from?: { pathname?: string } } | null)
        ?.from?.pathname;

      if (stateFrom && stateFrom !== '/login' && stateFrom !== '/register') {
        if (stateFrom === '/admin' && userRole !== 'admin') {
          return '/my-learning';
        }
        return stateFrom;
      }

      return userRole === 'admin' ? '/admin' : '/my-learning';
    },
    [location.state]
  );

  const completeSession = useCallback(
    (payload: AuthApiResponse, fallbackEmail?: string) => {
      const token =
        payload.token ?? payload.accessToken ?? payload.data?.token;
      const rawUser = payload.user ?? payload.data?.user;

      if (!token) {
        throw new Error('Authentication token was not returned by the server.');
      }

      localStorage.setItem('token', token);

      const normalizedUser: User = rawUser
        ? {
            ...rawUser,
            role: rawUser.role === 'admin' ? 'admin' : 'student',
          }
        : {
            id: 0,
            name: 'EduSpace User',
            email: fallbackEmail ?? '',
            role: 'student',
          };

      if (normalizedUser.theme === 'dark' || normalizedUser.theme === 'light') {
        setThemeStore(normalizedUser.theme);
      }

      loginStore(normalizedUser);
      toast.success(`Signed in as ${normalizedUser.name}`);

      const target = resolveRedirectTarget(normalizedUser.role);
      navigate(target, { replace: true });
    },
    [loginStore, setThemeStore, resolveRedirectTarget, navigate]
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      setErrorMessage(null);
      setIsSubmitting(true);

      try {
        const res = await api.post<AuthApiResponse>('/api/auth/login', {
          email: email.trim(),
          password,
        });
        completeSession(res.data, email.trim());
      } catch (err) {
        setErrorMessage(extractErrorMessage(err, 'Invalid email or password.'));
      } finally {
        setIsSubmitting(false);
      }
    },
    [completeSession]
  );

  const registerAccount = useCallback(
    async (name: string, email: string, password: string) => {
      setErrorMessage(null);
      setIsSubmitting(true);

      try {
        const res = await api.post<AuthApiResponse>('/api/auth/register', {
          name: name.trim(),
          email: email.trim(),
          password,
        });
        completeSession(res.data, email.trim());
      } catch (err) {
        setErrorMessage(
          extractErrorMessage(err, 'Could not create account. Please try again.')
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [completeSession]
  );

  const demoSignIn = useCallback(
    async (role: DemoRoleType) => {
      if (demoLoadingRole !== null || isSubmitting) return;

      setErrorMessage(null);
      setDemoLoadingRole(role);

      const creds = DEMO_CREDENTIALS[role];

      try {
        const res = await api.post<AuthApiResponse>('/api/auth/login', {
          email: creds.email,
          password: creds.password,
        });
        completeSession(res.data, creds.email);
      } catch (err) {
        setErrorMessage(
          extractErrorMessage(err, 'Demo sign-in failed. Please try again.')
        );
      } finally {
        setDemoLoadingRole(null);
      }
    },
    [demoLoadingRole, isSubmitting, completeSession]
  );

  return {
    isSubmitting,
    demoLoadingRole,
    errorMessage,
    setErrorMessage,
    signIn,
    registerAccount,
    demoSignIn,
  };
};