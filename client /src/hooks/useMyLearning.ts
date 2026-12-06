import { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import type { EnrolledCourse, UserRole } from '../types';

const isCanceledError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; name?: string };
  return (
    err.code === 'ERR_CANCELED' ||
    err.name === 'CanceledError' ||
    err.name === 'AbortError'
  );
};

export const useMyLearning = (isAuthenticated: boolean, userRole?: UserRole) => {
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(
    isAuthenticated && userRole === 'student'
  );
  const [error, setError] = useState<string | null>(null);
  const [unenrollingId, setUnenrollingId] = useState<number | null>(null);
  const [retryTick, setRetryTick] = useState<number>(0);

  const retry = useCallback(() => {
    setRetryTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || userRole !== 'student') {
      setEnrolledCourses([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();

    const loadMyCourses = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const res = await api.get<EnrolledCourse[]>('/api/enrollments/my-courses', {
          signal: controller.signal,
        });
        setEnrolledCourses(res.data);
      } catch (err) {
        if (isCanceledError(err)) return;
        setError('Failed to load your enrolled courses. Please try again.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadMyCourses();

    return () => controller.abort();
  }, [isAuthenticated, userRole, retryTick]);

  // Առաջին տարրը բազայից արդեն գալիս է ըստ last_accessed_at DESC (վերջին այցելած դասընթացը)
  const continueCourse = useMemo<EnrolledCourse | null>(() => {
    if (enrolledCourses.length === 0) return null;

    const withLastLesson = enrolledCourses.find(
      (c) => c.last_lesson_id != null && c.progress_percentage < 100
    );
    if (withLastLesson) return withLastLesson;

    const activeInProgress = enrolledCourses.find(
      (c) => c.progress_percentage > 0 && c.progress_percentage < 100
    );

    return activeInProgress ?? enrolledCourses[0];
  }, [enrolledCourses]);

  const stats = useMemo(() => {
    const enrolledCount = enrolledCourses.length;
    if (enrolledCount === 0) {
      return {
        enrolledCount: 0,
        completedLessonsCount: 0,
        overallProgress: 0,
      };
    }

    let completedLessonsCount = 0;
    let totalProgressSum = 0;

    for (const course of enrolledCourses) {
      completedLessonsCount += course.completed_lessons_count ?? 0;
      totalProgressSum += course.progress_percentage ?? 0;
    }

    const overallProgress = Math.round(totalProgressSum / enrolledCount);

    return {
      enrolledCount,
      completedLessonsCount,
      overallProgress,
    };
  }, [enrolledCourses]);

  const unenroll = useCallback(
    async (courseId: number) => {
      if (unenrollingId !== null) return;

      const previousCourses = enrolledCourses;
      setUnenrollingId(courseId);

      setEnrolledCourses((prev) => prev.filter((c) => c.id !== courseId));

      try {
        await api.delete(`/api/enrollments/${courseId}`);
        toast.success('Unenrolled from course.');
      } catch (err: unknown) {
        setEnrolledCourses(previousCourses);
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message || 'Failed to unenroll from course.';
        toast.error(message);
      } finally {
        setUnenrollingId(null);
      }
    },
    [enrolledCourses, unenrollingId]
  );

  return {
    enrolledCourses,
    continueCourse,
    stats,
    isLoading,
    error,
    unenrollingId,
    retry,
    unenroll,
  };
};