import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import type {
  CourseDetailsData,
  EnrolledCourse,
  LessonData,
  LessonTabType,
  UserRole,
} from '../types';

const isCanceledError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; name?: string };
  return (
    err.code === 'ERR_CANCELED' ||
    err.name === 'CanceledError' ||
    err.name === 'AbortError'
  );
};

interface CompleteLessonResponse {
  completed_lessons_count: number;
  total_lessons_count: number;
  progress_percentage: number;
}

const getStorageKey = (courseId: string) => `eduspace:lastPosition:${courseId}`;

export const useCourseDetails = (
  courseId: string | undefined,
  userRole?: UserRole | string,
  fromDashboardEdit?: boolean,
  preferredLessonId?: number | null,
  preferredTab?: LessonTabType | null
) => {
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [course, setCourse] = useState<CourseDetailsData | null>(null);
  const [lessons, setLessons] = useState<LessonData[]>([]);
  const [activeLesson, setActiveLesson] = useState<LessonData | null>(null);
  const [restoredTab, setRestoredTab] = useState<LessonTabType>('notes');

  const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
  const [isEnrolling, setIsEnrolling] = useState<boolean>(false);

  const [completedLessonsCount, setCompletedLessonsCount] = useState<number>(0);
  const [totalLessonsCount, setTotalLessonsCount] = useState<number>(0);
  const [progressPercentage, setProgressPercentage] = useState<number>(0);

  const [isEditingCourse, setIsEditingCourse] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const completedInSessionRef = useRef<Set<number>>(new Set());

  const recalculateProgress = useCallback((list: LessonData[]) => {
    const total = list.length;
    const completed = list.reduce((acc, l) => (l.is_completed ? acc + 1 : acc), 0);
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    setTotalLessonsCount(total);
    setCompletedLessonsCount(completed);
    setProgressPercentage(pct);
  }, []);

  useEffect(() => {
    completedInSessionRef.current.clear();

    if (!courseId) {
      setError('Invalid course ID.');
      setIsLoading(false);
      return;
    }

    const numericCourseId = Number(courseId);
    const controller = new AbortController();

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const [courseRes, lessonsRes, enrollmentsRes] = await Promise.all([
          api.get<CourseDetailsData>(`/api/courses/${courseId}`, {
            signal: controller.signal,
          }),
          api.get<LessonData[]>(`/api/courses/${courseId}/lessons`, {
            signal: controller.signal,
          }),
          userRole === 'student'
            ? api.get<EnrolledCourse[]>('/api/enrollments/my-courses', {
                signal: controller.signal,
              })
            : null,
        ]);

        if (controller.signal.aborted) return;

        const fetchedLessons: LessonData[] = lessonsRes.data.map((l) => ({
          ...l,
          is_completed: Boolean(l.is_completed),
        }));

        setCourse(courseRes.data);
        setLessons(fetchedLessons);
        recalculateProgress(fetchedLessons);

        let dbEnrollment: EnrolledCourse | undefined;

        if (userRole === 'admin') {
          setIsEnrolled(true);
        } else if (enrollmentsRes && Number.isFinite(numericCourseId)) {
          dbEnrollment = enrollmentsRes.data.find((c) => c.id === numericCourseId);
          setIsEnrolled(Boolean(dbEnrollment));
        }

        let localSaved: { lessonId?: number; tab?: LessonTabType } | null = null;
        try {
          const raw = localStorage.getItem(getStorageKey(courseId));
          if (raw) {
            localSaved = JSON.parse(raw) as { lessonId?: number; tab?: LessonTabType };
          }
        } catch {
          localSaved = null;
        }

        const resolvedLessonId =
          preferredLessonId ??
          dbEnrollment?.last_lesson_id ??
          localSaved?.lessonId ??
          null;

        const matchedLesson =
          resolvedLessonId != null
            ? fetchedLessons.find((l) => l.id === resolvedLessonId)
            : undefined;

        setActiveLesson(
          matchedLesson ?? (fetchedLessons.length > 0 ? fetchedLessons[0] : null)
        );

        const resolvedTab: LessonTabType =
          preferredTab ??
          (dbEnrollment?.last_tab === 'discussion' ? 'discussion' : null) ??
          (localSaved?.tab === 'discussion' ? 'discussion' : 'notes');

        setRestoredTab(resolvedTab);
        setIsEditingCourse(Boolean(fromDashboardEdit && userRole === 'admin'));
      } catch (err: unknown) {
        if (isCanceledError(err)) return;

        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 403) {
          setError('Access Denied: You must be enrolled to view this course.');
        } else if (status === 404) {
          setError('Course not found.');
        } else {
          setError('An unexpected error occurred.');
          toast.error('Failed to load details.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void fetchData();

    return () => {
      controller.abort();
    };
  }, [
    courseId,
    fromDashboardEdit,
    userRole,
    preferredLessonId,
    preferredTab,
    recalculateProgress,
  ]);

  const recordLastPosition = useCallback(
    (lessonId: number, tab: LessonTabType) => {
      if (!courseId) return;

      try {
        localStorage.setItem(
          getStorageKey(courseId),
          JSON.stringify({ lessonId, tab })
        );
      } catch {
        // Ignore storage quota errors
      }

      if (userRole === 'student' && isEnrolled) {
        void api
          .patch(`/api/enrollments/${courseId}/last-lesson`, { lessonId, tab })
          .catch((err) => {
            if (!isCanceledError(err)) {
              console.error('Failed to persist last lesson position:', err);
            }
          });
      }
    },
    [courseId, userRole, isEnrolled]
  );

  const enrollInCourse = async () => {
    if (!courseId || isEnrolling) return;

    setIsEnrolling(true);
    try {
      await api.post(`/api/enrollments/${courseId}`);
      setIsEnrolled(true);
      toast.success('Enrolled in course! Your progress will now be tracked.');
      if (activeLesson) {
        recordLastPosition(activeLesson.id, restoredTab);
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to enroll in course.';
      toast.error(message);
    } finally {
      setIsEnrolling(false);
    }
  };

  const completeLesson = useCallback(
    async (lessonId: number): Promise<boolean> => {
      if (!courseId) return false;
      if (userRole !== 'student' || !isEnrolled) return false;

      const existingLesson = lessons.find((l) => l.id === lessonId);
      if (existingLesson?.is_completed) {
        return true;
      }
      if (completedInSessionRef.current.has(lessonId)) {
        return false;
      }

      completedInSessionRef.current.add(lessonId);

      try {
        const res = await api.post<CompleteLessonResponse>(
          `/api/courses/${courseId}/lessons/${lessonId}/complete`
        );

        setLessons((prev) =>
          prev.map((item) =>
            item.id === lessonId ? { ...item, is_completed: true } : item
          )
        );

        setActiveLesson((prev) =>
          prev && prev.id === lessonId ? { ...prev, is_completed: true } : prev
        );

        if (typeof res.data.completed_lessons_count === 'number') {
          setCompletedLessonsCount(res.data.completed_lessons_count);
        }
        if (typeof res.data.total_lessons_count === 'number') {
          setTotalLessonsCount(res.data.total_lessons_count);
        }
        if (typeof res.data.progress_percentage === 'number') {
          setProgressPercentage(res.data.progress_percentage);
        }

        toast.success('Lesson completed');
        return true;
      } catch (err) {
        completedInSessionRef.current.delete(lessonId);
        console.error('Auto-complete lesson failed:', err);
        return false;
      }
    },
    [courseId, userRole, isEnrolled, lessons]
  );

  const deleteCourse = async () => {
    if (!courseId || isSubmitting) return;
    if (!window.confirm('Delete this course? All lessons will be lost.')) return;

    setIsSubmitting(true);
    try {
      await api.delete(`/api/courses/${courseId}`);
      toast.success('Course deleted successfully.');
      navigate('/admin', { replace: true });
    } catch {
      toast.error('Failed to delete course.');
      setIsSubmitting(false);
    }
  };

  const exitEditMode = () => {
    if (fromDashboardEdit) {
      navigate('/admin');
    } else {
      setIsEditingCourse(false);
    }
  };

  const updateCourse = async (editTitle: string, editDescription: string) => {
    if (!courseId || isSubmitting || !editTitle.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await api.put(`/api/courses/${courseId}`, {
        title: editTitle.trim(),
        description: editDescription.trim(),
      });

      setCourse(res.data.course);
      toast.success('Course updated.');
      exitEditMode();
    } catch {
      toast.error('Failed to update course.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteLesson = async (lessonId: number) => {
    if (!courseId || isSubmitting) return;
    if (!window.confirm('Are you sure you want to delete this lesson?')) return;

    try {
      await api.delete(`/api/courses/${courseId}/lessons/${lessonId}`);

      const updatedLessons = lessons.filter((l) => l.id !== lessonId);
      setLessons(updatedLessons);
      recalculateProgress(updatedLessons);

      if (activeLesson?.id === lessonId) {
        setActiveLesson(updatedLessons.length > 0 ? updatedLessons[0] : null);
      }
      toast.success('Lesson deleted.');
    } catch {
      toast.error('Failed to delete lesson.');
    }
  };

  const saveLesson = async (
    lessonId: number | null,
    formData: { title: string; video_url: string; content: string }
  ): Promise<boolean> => {
    if (!courseId || !formData.title.trim() || isSubmitting) return false;

    const sanitizedPayload = {
      title: formData.title.trim(),
      video_url: formData.video_url.trim(),
      content: formData.content.trim(),
    };

    setIsSubmitting(true);
    try {
      if (lessonId) {
        const res = await api.put(
          `/api/courses/${courseId}/lessons/${lessonId}`,
          sanitizedPayload
        );
        const updatedLesson: LessonData = {
          ...res.data.lesson,
          is_completed:
            lessons.find((l) => l.id === lessonId)?.is_completed ??
            Boolean(res.data.lesson.is_completed),
        };

        setLessons((prev) => prev.map((l) => (l.id === lessonId ? updatedLesson : l)));
        if (activeLesson?.id === lessonId) setActiveLesson(updatedLesson);
        toast.success('Lesson updated successfully.');
      } else {
        const maxOrder = lessons.reduce((max, l) => Math.max(max, l.order_index), 0);
        const nextOrder = maxOrder + 1;

        const res = await api.post(`/api/courses/${courseId}/lessons`, {
          ...sanitizedPayload,
          order_index: nextOrder,
        });
        const addedLesson: LessonData = {
          ...res.data.lesson,
          is_completed: false,
        };

        const nextList = [...lessons, addedLesson];
        setLessons(nextList);
        recalculateProgress(nextList);

        if (!activeLesson) setActiveLesson(addedLesson);
        toast.success('Lesson added successfully.');
      }
      return true;
    } catch {
      toast.error(lessonId ? 'Failed to update lesson.' : 'Failed to add lesson.');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isLoading,
    error,
    course,
    lessons,
    activeLesson,
    restoredTab,
    isEnrolled,
    isEnrolling,
    completedLessonsCount,
    totalLessonsCount,
    progressPercentage,
    isEditingCourse,
    isSubmitting,
    setIsEditingCourse,
    setActiveLesson,
    recordLastPosition,
    enrollInCourse,
    completeLesson,
    deleteCourse,
    updateCourse,
    deleteLesson,
    saveLesson,
    exitEditMode,
  };
};