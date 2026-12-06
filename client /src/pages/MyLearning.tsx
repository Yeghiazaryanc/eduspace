import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  TrendingUp,
  Play,
  ArrowRight,
  Trash2,
  Compass,
  LayoutDashboard,
  AlertCircle,
  RotateCcw,
  Layout,
  Server,
  Network,
  Container,
  Cpu,
  X,
  Loader2,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useMyLearning } from '../hooks/useMyLearning';
import { ProgressBar } from '../components/ProgressBar';
import type { CourseCategory, EnrolledCourse } from '../types';

const CATEGORY_ICONS: Record<
  CourseCategory,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  Frontend: Layout,
  Backend: Server,
  'System Design': Network,
  DevOps: Container,
  'CS Core': Cpu,
};

const getResumeHref = (course: EnrolledCourse): string => {
  const targetLessonId = course.last_lesson_id ?? course.next_lesson_id;
  const tab = course.last_tab === 'discussion' ? 'discussion' : 'notes';

  if (targetLessonId) {
    return `/courses/${course.id}?lesson=${targetLessonId}&tab=${tab}`;
  }
  return `/courses/${course.id}`;
};

const getResumeButtonLabel = (course: EnrolledCourse): string => {
  if (course.progress_percentage === 100) return 'Review Course';
  if (course.last_lesson_id || course.completed_lessons_count > 0) {
    return 'Resume Lesson';
  }
  return 'Start Course';
};

const MyLearningSkeleton: React.FC = () => (
  <div className="space-y-8 animate-pulse">
    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-80 rounded bg-zinc-100 dark:bg-zinc-800/70" />
      </div>
      <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:w-[440px]">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-20 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          />
        ))}
      </div>
    </div>

    <div>
      <div className="mb-3 h-5 w-36 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-36 w-full rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900" />
    </div>

    <div>
      <div className="mb-4 h-5 w-44 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-64 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
          />
        ))}
      </div>
    </div>
  </div>
);

export const MyLearning: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const isAdmin = user?.role === 'admin';
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Learner';

  const {
    enrolledCourses,
    continueCourse,
    stats,
    isLoading,
    error,
    unenrollingId,
    retry,
    unenroll,
  } = useMyLearning(isAuthenticated, user?.role);

  const [courseToDrop, setCourseToDrop] = useState<EnrolledCourse | null>(null);

  const handleConfirmUnenroll = async () => {
    if (!courseToDrop) return;
    const targetId = courseToDrop.id;
    setCourseToDrop(null);
    await unenroll(targetId);
  };

  if (isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-400">
          <LayoutDashboard className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Student Learning View
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Admin accounts manage courses rather than student enrollments.
        </p>
        <Link
          to="/admin"
          className="mt-6 inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          <span>Go to Admin Studio</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <MyLearningSkeleton />;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400">
          <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
          Could not load My Learning
        </h2>
        <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
          {error}
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
          <span>Try Again</span>
        </button>
      </div>
    );
  }

  const ContinueIcon = continueCourse
    ? CATEGORY_ICONS[continueCourse.category] ?? BookOpen
    : BookOpen;

  const activeLessonLabel = continueCourse
    ? continueCourse.last_lesson_title || continueCourse.next_lesson_title
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            Track your active courses, lesson completion, and resume right where you left off.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:w-[450px] lg:shrink-0">
          <div className="rounded-xl border border-zinc-200 bg-white px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span className="truncate">Enrolled</span>
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-zinc-400" strokeWidth={1.75} />
            </div>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-zinc-50">
              {stats.enrolledCount}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span className="truncate">Completed</span>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-zinc-400" strokeWidth={1.75} />
            </div>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-zinc-50">
              {stats.completedLessonsCount}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span className="truncate">Avg. Progress</span>
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-zinc-400" strokeWidth={1.75} />
            </div>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-zinc-50">
              {stats.overallProgress}%
            </p>
          </div>
        </div>
      </div>

      {enrolledCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <Compass className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            No enrolled courses yet
          </h2>
          <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
            Browse our catalog and enroll in a course to start tracking your progress.
          </p>
          <Link
            to="/courses"
            className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <span>Explore Courses</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>
      ) : (
        <>
          {continueCourse && (
            <section aria-labelledby="continue-learning-heading">
              <h2
                id="continue-learning-heading"
                className="mb-3 text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                Continue Learning
              </h2>

              <div className="flex w-full flex-col justify-between gap-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:flex-row lg:items-center dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-20 w-full shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 sm:h-20 sm:w-32 dark:border-zinc-800 dark:bg-zinc-950">
                    <ContinueIcon
                      className="h-7 w-7 text-indigo-600 dark:text-indigo-400"
                      strokeWidth={1.75}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {continueCourse.category}
                      </span>
                      <span className="text-xs text-zinc-400 dark:text-zinc-500">
                        {continueCourse.level}
                      </span>
                    </div>

                    <Link
                      to={getResumeHref(continueCourse)}
                      className="mt-1.5 block truncate text-lg font-semibold tracking-tight text-zinc-950 transition-colors hover:text-indigo-600 dark:text-zinc-50 dark:hover:text-indigo-400"
                    >
                      {continueCourse.title}
                    </Link>

                    <p className="mt-1 truncate text-sm text-zinc-500 dark:text-zinc-400">
                      {activeLessonLabel ? (
                        <>
                          <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            {continueCourse.last_lesson_title ? 'Last topic:' : 'Next up:'}
                          </span>{' '}
                          {activeLessonLabel}
                        </>
                      ) : (
                        'All lessons completed'
                      )}
                    </p>
                  </div>
                </div>

                <div className="w-full lg:w-72 lg:shrink-0">
                  <ProgressBar value={continueCourse.progress_percentage} size="md" />
                  <p className="mt-1.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                    {continueCourse.completed_lessons_count}/{continueCourse.total_lessons_count}{' '}
                    lessons completed
                  </p>
                </div>

                <div className="w-full lg:w-auto lg:shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(getResumeHref(continueCourse))}
                    className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 lg:w-auto dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    <Play className="h-4 w-4" strokeWidth={1.75} />
                    <span>{getResumeButtonLabel(continueCourse)}</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          <section aria-labelledby="enrolled-courses-heading" className="space-y-4">
            <div className="flex items-center gap-2.5">
              <h2
                id="enrolled-courses-heading"
                className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                My Enrolled Courses
              </h2>
              <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-xs font-medium text-zinc-600 tabular-nums dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                {enrolledCourses.length}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {enrolledCourses.map((course) => {
                const isDropping = unenrollingId === course.id;
                const courseHref = getResumeHref(course);

                return (
                  <article
                    key={course.id}
                    className="flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {course.category}
                        </span>
                        <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {course.level}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setCourseToDrop(course)}
                        disabled={isDropping}
                        aria-label={`Unenroll from ${course.title}`}
                        title="Unenroll from course"
                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        {isDropping ? (
                          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                        ) : (
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>

                    <Link
                      to={courseHref}
                      className="mt-3 line-clamp-1 text-lg font-semibold tracking-tight text-zinc-950 transition-colors hover:text-indigo-600 dark:text-zinc-50 dark:hover:text-indigo-400"
                    >
                      {course.title}
                    </Link>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {course.description}
                    </p>

                    <div className="mt-5 space-y-1.5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
                      <ProgressBar value={course.progress_percentage} size="sm" />
                      <div className="flex items-center justify-between text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                        <span>
                          {course.completed_lessons_count}/{course.total_lessons_count} lessons
                        </span>
                        <span>{course.duration_hours}h</span>
                      </div>
                    </div>

                    <div className="mt-auto pt-4">
                      <button
                        type="button"
                        onClick={() => navigate(courseHref)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                      >
                        <span>Continue Learning</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {courseToDrop && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unenroll-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
          onClick={() => setCourseToDrop(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="unenroll-modal-title"
                  className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
                >
                  Unenroll from course?
                </h3>
                <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                  Are you sure you want to remove{' '}
                  <span className="font-medium text-zinc-900 dark:text-zinc-200">
                    {courseToDrop.title}
                  </span>{' '}
                  from your enrolled courses?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCourseToDrop(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCourseToDrop(null)}
                className="inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmUnenroll()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-rose-500"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Unenroll</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyLearning;