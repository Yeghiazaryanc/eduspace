import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import type { Notification } from '../types';

const POLLING_INTERVAL_MS = 30_000;

const isCanceledError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; name?: string };
  return (
    err.code === 'ERR_CANCELED' ||
    err.name === 'CanceledError' ||
    err.name === 'AbortError'
  );
};

/**
 * Custom Hook՝ ծանուցումների Short Polling-ի, կարդացված նշելու և մաքրելու համար։
 * enabled = false դեպքում (օր.՝ Guest ռեժիմ) ոչ մի ցանցային հարցում չի կատարվում։
 */
export const useNotifications = (enabled = true) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);

  const fetchControllerRef = useRef<AbortController | null>(null);
  const hasLoadedOnceRef = useRef<boolean>(false);

  const fetchNotifications = useCallback(async () => {
    if (!enabled) return;

    fetchControllerRef.current?.abort();
    const controller = new AbortController();
    fetchControllerRef.current = controller;

    if (!hasLoadedOnceRef.current) {
      setIsLoading(true);
    }

    try {
      const res = await api.get<Notification[]>('/api/notifications', {
        signal: controller.signal,
      });
      setNotifications(res.data);
      hasLoadedOnceRef.current = true;
    } catch (error) {
      if (isCanceledError(error)) return;
      console.error('Failed to fetch notifications', error);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      fetchControllerRef.current?.abort();
      setNotifications([]);
      setIsLoading(false);
      hasLoadedOnceRef.current = false;
      return;
    }

    fetchNotifications();

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    }, POLLING_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
      fetchControllerRef.current?.abort();
    };
  }, [enabled, fetchNotifications]);

  // Derived State՝ O(n) Time, O(1) Space (առանց միջանկյալ filter զանգվածի)
  const unreadCount = notifications.reduce(
    (count, n) => (n.is_read ? count : count + 1),
    0
  );

  const markAsRead = async () => {
    if (!enabled || unreadCount === 0) return;

    fetchControllerRef.current?.abort();

    try {
      await api.put('/api/notifications/read');
      setNotifications((prev) =>
        prev.map((n) => (n.is_read ? n : { ...n, is_read: true }))
      );
    } catch {
      toast.error('Failed to mark notifications as read.');
    }
  };

  const clearAll = async () => {
    if (!enabled || notifications.length === 0) return;

    fetchControllerRef.current?.abort();

    try {
      await api.delete('/api/notifications');
      setNotifications([]);
    } catch {
      toast.error('Failed to clear notifications.');
    }
  };

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    clearAll,
  };
};