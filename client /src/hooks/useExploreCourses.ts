import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import type { Course, CourseCategory, CourseLevel, UserRole } from '../types';

export type CategoryFilter = 'All' | CourseCategory;
export type LevelFilter = 'All' | CourseLevel;

const VALID_CATEGORIES = new Set<string>([
  'All',
  'Frontend',
  'Backend',
  'System Design',
  'DevOps',
  'CS Core',
]);

const VALID_LEVELS = new Set<string>([
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
]);

const SEARCH_DEBOUNCE_MS = 500;

const isCanceledError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; name?: string };
  return (
    err.code === 'ERR_CANCELED' ||
    err.name === 'CanceledError' ||
    err.name === 'AbortError'
  );
};

export const useExploreCourses = (
  isAuthenticated: boolean,
  userRole?: UserRole
) => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Կարդում ենք սկզբնական ֆիլտրերը URL-ից (refresh / share link աջակցություն)
  const rawCategory = searchParams.get('category') || 'All';
  const category: CategoryFilter = VALID_CATEGORIES.has(rawCategory)
    ? (rawCategory as CategoryFilter)
    : 'All';

  const rawLevel = searchParams.get('level') || 'All';
  const level: LevelFilter = VALID_LEVELS.has(rawLevel)
    ? (rawLevel as LevelFilter)
    : 'All';

  const urlSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState<string>(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(urlSearch.trim());

  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<Set<number>>(() => new Set());
  const [enrollingIds, setEnrollingIds] = useState<Set<number>>(() => new Set());

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState<number>(0);

  // Եթե URL-ի search-ը փոխվի արտաքինից (օր.՝ browser Back/Forward), սինխրոնիզացնում ենք input-ը
  useEffect(() => {
    setSearchInput(urlSearch);
    setDebouncedSearch(urlSearch.trim());
  }, [urlSearch]);

  // 500ms Debounce + URL sync search դաշտի համար
  useEffect(() => {
    const trimmed = searchInput.trim();
    const timerId = setTimeout(() => {
      setDebouncedSearch(trimmed);

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) {
            next.set('search', trimmed);
          } else {
            next.delete('search');
          }
          return next;
        },
        { replace: true }
      );
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timerId);
  }, [searchInput, setSearchParams]);

  const setCategory = useCallback(
    (nextCategory: CategoryFilter) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextCategory === 'All') {
            next.delete('category');
          } else {
            next.set('category', nextCategory);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setLevel = useCallback(
    (nextLevel: LevelFilter) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextLevel === 'All') {
            next.delete('level');
          } else {
            next.set('level', nextLevel);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const resetFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const retry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  // 1. Բեռնում ենք ուսանողի գրանցումները ՄԻԱՅՆ երբ օգտատերը լոգին եղած Student է
  useEffect(() => {
    if (!isAuthenticated || userRole !== 'student') {
      setEnrolledIds(new Set());
      return;
    }

    const controller = new AbortController();

    api
      .get<Array<{ id: number }>>('/api/enrollments/my-courses', {
        signal: controller.signal,
      })
      .then((res) => {
        setEnrolledIds(new Set(res.data.map((c) => c.id)));
      })
      .catch((err) => {
        if (isCanceledError(err)) return;
        console.error('Failed to fetch enrolled course IDs:', err);
      });

    return () => controller.abort();
  }, [isAuthenticated, userRole, retryCount]);

  // 2. Բեռնում ենք կատալոգը՝ SQL մակարդակի ֆիլտրմամբ + AbortController-ով
  useEffect(() => {
    const controller = new AbortController();

    const fetchCourses = async () => {
      setIsLoading(true);
      setError(null);

      const params: Record<string, string> = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (category !== 'All') params.category = category;
      if (level !== 'All') params.level = level;

      try {
        const res = await api.get<Course[]>('/api/courses', {
          params,
          signal: controller.signal,
        });
        setCourses(res.data);
      } catch (err) {
        if (isCanceledError(err)) return;
        setError('Failed to load courses. Please check your connection and try again.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void fetchCourses();

    return () => controller.abort();
  }, [debouncedSearch, category, level, retryCount]);

  // 3. Enroll գործողություն (per-card loading state + անմիջապես UI թարմացում առանց reload-ի)
  const enroll = useCallback(async (courseId: number) => {
    setEnrollingIds((prev) => {
      if (prev.has(courseId)) return prev;
      const next = new Set(prev);
      next.add(courseId);
      return next;
    });

    try {
      await api.post(`/api/enrollments/${courseId}`);
      toast.success('Successfully enrolled in the course!');

      setEnrolledIds((prev) => {
        const next = new Set(prev);
        next.add(courseId);
        return next;
      });

      // Անմիջապես թարմացնում ենք նաև քարտի students_count-ը
      setCourses((prev) =>
        prev.map((c) => {
          if (c.id !== courseId) return c;
          const nextCount = (c.students_count ?? c.enrolled_count ?? 0) + 1;
          return {
            ...c,
            students_count: nextCount,
            enrolled_count: nextCount,
          };
        })
      );
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to enroll in course.';
      toast.error(message);
    } finally {
      setEnrollingIds((prev) => {
        if (!prev.has(courseId)) return prev;
        const next = new Set(prev);
        next.delete(courseId);
        return next;
      });
    }
  }, []);

  const hasActiveFilters =
    category !== 'All' || level !== 'All' || searchInput.trim() !== '';

  return {
    courses,
    enrolledIds,
    enrollingIds,
    isLoading,
    error,
    category,
    setCategory,
    level,
    setLevel,
    searchInput,
    setSearchInput,
    hasActiveFilters,
    resetFilters,
    retry,
    enroll,
  };
};