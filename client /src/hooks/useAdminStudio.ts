import { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import type {
  AdminStats,
  Course,
  CourseCategory,
  CourseLevel,
  LessonData,
} from '../types';

export interface CourseFormValues {
  title: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  duration_hours: string;
  tech_stack_input: string;
}

export interface LessonFormValues {
  title: string;
  video_url: string;
  content: string;
  order_index: string;
}

const isCanceledError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; name?: string };
  return (
    err.code === 'ERR_CANCELED' ||
    err.name === 'CanceledError' ||
    err.name === 'AbortError'
  );
};

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (!error || typeof error !== 'object') return fallback;
  const msg = (error as { response?: { data?: { message?: string } } }).response
    ?.data?.message;
  return typeof msg === 'string' && msg.trim() ? msg : fallback;
};

export const parseTechStackInput = (raw: string): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(',')) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }

  return result;
};

export const useAdminStudio = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState<number>(0);

  const [isSavingCourse, setIsSavingCourse] = useState<boolean>(false);
  const [isDeletingCourse, setIsDeletingCourse] = useState<boolean>(false);

  // Lessons Manager State
  const [activeLessonsCourse, setActiveLessonsCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<LessonData[]>([]);
  const [isLoadingLessons, setIsLoadingLessons] = useState<boolean>(false);
  const [isSavingLesson, setIsSavingLesson] = useState<boolean>(false);
  const [deletingLessonId, setDeletingLessonId] = useState<number | null>(null);

  const retry = useCallback(() => {
    setRetryTick((prev) => prev + 1);
  }, []);

  const computeFallbackStats = useCallback((list: Course[]): AdminStats => {
    let totalLessons = 0;
    let totalEnrollments = 0;

    for (const c of list) {
      totalLessons += c.lessons_count ?? 0;
      totalEnrollments += c.students_count ?? c.enrolled_count ?? 0;
    }

    return {
      total_courses: list.length,
      total_students: 0,
      total_lessons: totalLessons,
      total_enrollments: totalEnrollments,
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadStudioData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const [coursesRes, statsRes] = await Promise.all([
          api.get<Course[]>('/api/courses', { signal: controller.signal }),
          api
            .get<AdminStats>('/api/admin/stats', { signal: controller.signal })
            .catch((err) => {
              if (isCanceledError(err)) throw err;
              return null;
            }),
        ]);

        if (controller.signal.aborted) return;

        const fetchedCourses = coursesRes.data;
        setCourses(fetchedCourses);

        if (statsRes?.data) {
          setStats(statsRes.data);
        } else {
          setStats(computeFallbackStats(fetchedCourses));
        }
      } catch (err) {
        if (isCanceledError(err)) return;
        setError('Failed to load studio data. Please try again.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadStudioData();

    return () => controller.abort();
  }, [retryTick, computeFallbackStats]);

  const effectiveStats = useMemo<AdminStats>(() => {
    if (stats) return stats;
    return computeFallbackStats(courses);
  }, [stats, courses, computeFallbackStats]);

  const saveCourse = useCallback(
    async (
      editingCourseId: number | null,
      values: CourseFormValues
    ): Promise<boolean> => {
      const title = values.title.trim();
      const description = values.description.trim();
      const duration = Number(values.duration_hours);

      if (!title || !description || isSavingCourse) return false;
      if (!Number.isFinite(duration) || duration <= 0 || duration > 999.9) {
        toast.error('Duration must be a positive number up to 999.9 hours.');
        return false;
      }

      const payload = {
        title,
        description,
        category: values.category,
        level: values.level,
        duration_hours: Math.round(duration * 10) / 10,
        tech_stack: parseTechStackInput(values.tech_stack_input),
      };

      setIsSavingCourse(true);
      try {
        if (editingCourseId !== null) {
          const res = await api.put<{ course: Course }>(
            `/api/courses/${editingCourseId}`,
            payload
          );
          const updated = res.data.course;

          setCourses((prev) =>
            prev.map((c) =>
              c.id === editingCourseId
                ? {
                    ...c,
                    ...updated,
                    lessons_count: c.lessons_count ?? 0,
                    students_count: c.students_count ?? c.enrolled_count ?? 0,
                  }
                : c
            )
          );
          toast.success('Course updated.');
        } else {
          const res = await api.post<{ course: Course }>('/api/courses', payload);
          const created: Course = {
            ...res.data.course,
            lessons_count: 0,
            students_count: 0,
            likes_count: 0,
            comments_count: 0,
            enrolled_count: 0,
            total_likes: 0,
            is_liked_by_user: false,
          };

          setCourses((prev) => [created, ...prev]);
          setStats((prev) =>
            prev
              ? { ...prev, total_courses: prev.total_courses + 1 }
              : prev
          );
          toast.success('Course created.');
        }
        return true;
      } catch (err) {
        toast.error(
          getApiErrorMessage(
            err,
            editingCourseId !== null
              ? 'Failed to update course.'
              : 'Failed to create course.'
          )
        );
        return false;
      } finally {
        setIsSavingCourse(false);
      }
    },
    [isSavingCourse]
  );

  const deleteCourse = useCallback(
    async (course: Course): Promise<boolean> => {
      if (isDeletingCourse) return false;

      setIsDeletingCourse(true);
      try {
        await api.delete(`/api/courses/${course.id}`);

        const removedLessons = course.lessons_count ?? 0;
        const removedEnrollments = course.students_count ?? course.enrolled_count ?? 0;

        setCourses((prev) => prev.filter((c) => c.id !== course.id));
        setStats((prev) =>
          prev
            ? {
                ...prev,
                total_courses: Math.max(0, prev.total_courses - 1),
                total_lessons: Math.max(0, prev.total_lessons - removedLessons),
                total_enrollments: Math.max(
                  0,
                  prev.total_enrollments - removedEnrollments
                ),
              }
            : prev
        );

        if (activeLessonsCourse?.id === course.id) {
          setActiveLessonsCourse(null);
          setLessons([]);
        }

        toast.success('Course deleted.');
        return true;
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to delete course.'));
        return false;
      } finally {
        setIsDeletingCourse(false);
      }
    },
    [isDeletingCourse, activeLessonsCourse]
  );

  const openLessonsManager = useCallback(async (course: Course) => {
    setActiveLessonsCourse(course);
    setLessons([]);
    setIsLoadingLessons(true);

    try {
      const res = await api.get<LessonData[]>(`/api/courses/${course.id}/lessons`);
      const sorted = [...res.data].sort(
        (a, b) => a.order_index - b.order_index || a.id - b.id
      );
      setLessons(sorted);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load lessons.'));
    } finally {
      setIsLoadingLessons(false);
    }
  }, []);

  const closeLessonsManager = useCallback(() => {
    setActiveLessonsCourse(null);
    setLessons([]);
  }, []);

  const saveLesson = useCallback(
    async (
      editingLessonId: number | null,
      values: LessonFormValues
    ): Promise<boolean> => {
      if (!activeLessonsCourse || isSavingLesson) return false;

      const title = values.title.trim();
      if (!title) {
        toast.error('Lesson title is required.');
        return false;
      }

      const parsedOrder = Number(values.order_index);
      const nextOrder =
        Number.isFinite(parsedOrder) && parsedOrder >= 0
          ? Math.floor(parsedOrder)
          : lessons.reduce((max, l) => Math.max(max, l.order_index), 0) + 1;

      const payload = {
        title,
        video_url: values.video_url.trim(),
        content: values.content.trim(),
        order_index: nextOrder,
      };

      setIsSavingLesson(true);
      try {
        if (editingLessonId !== null) {
          const res = await api.put<{ lesson: LessonData }>(
            `/api/courses/${activeLessonsCourse.id}/lessons/${editingLessonId}`,
            payload
          );
          const updated = res.data.lesson;
          setLessons((prev) =>
            [...prev.map((l) => (l.id === editingLessonId ? updated : l))].sort(
              (a, b) => a.order_index - b.order_index || a.id - b.id
            )
          );
          toast.success('Lesson updated.');
        } else {
          const res = await api.post<{ lesson: LessonData }>(
            `/api/courses/${activeLessonsCourse.id}/lessons`,
            payload
          );
          const created = res.data.lesson;
          setLessons((prev) =>
            [...prev, created].sort(
              (a, b) => a.order_index - b.order_index || a.id - b.id
            )
          );

          setCourses((prev) =>
            prev.map((c) =>
              c.id === activeLessonsCourse.id
                ? { ...c, lessons_count: (c.lessons_count ?? 0) + 1 }
                : c
            )
          );
          setStats((prev) =>
            prev ? { ...prev, total_lessons: prev.total_lessons + 1 } : prev
          );
          toast.success('Lesson added.');
        }
        return true;
      } catch (err) {
        toast.error(
          getApiErrorMessage(
            err,
            editingLessonId !== null
              ? 'Failed to update lesson.'
              : 'Failed to add lesson.'
          )
        );
        return false;
      } finally {
        setIsSavingLesson(false);
      }
    },
    [activeLessonsCourse, isSavingLesson, lessons]
  );

  const deleteLesson = useCallback(
    async (lessonId: number): Promise<void> => {
      if (!activeLessonsCourse || deletingLessonId !== null) return;

      setDeletingLessonId(lessonId);
      try {
        await api.delete(
          `/api/courses/${activeLessonsCourse.id}/lessons/${lessonId}`
        );
        setLessons((prev) => prev.filter((l) => l.id !== lessonId));
        setCourses((prev) =>
          prev.map((c) =>
            c.id === activeLessonsCourse.id
              ? { ...c, lessons_count: Math.max(0, (c.lessons_count ?? 0) - 1) }
              : c
          )
        );
        setStats((prev) =>
          prev
            ? { ...prev, total_lessons: Math.max(0, prev.total_lessons - 1) }
            : prev
        );
        toast.success('Lesson deleted.');
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to delete lesson.'));
      } finally {
        setDeletingLessonId(null);
      }
    },
    [activeLessonsCourse, deletingLessonId]
  );

  return {
    courses,
    stats: effectiveStats,
    isLoading,
    error,
    isSavingCourse,
    isDeletingCourse,
    activeLessonsCourse,
    lessons,
    isLoadingLessons,
    isSavingLesson,
    deletingLessonId,
    retry,
    saveCourse,
    deleteCourse,
    openLessonsManager,
    closeLessonsManager,
    saveLesson,
    deleteLesson,
  };
};