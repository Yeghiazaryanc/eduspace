import React, { useState, useEffect, useCallback } from 'react';
import {
  useParams,
  useNavigate,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  FileText,
  MessageSquare,
  CheckCircle2,
  Sparkles,
  UserPlus,
  LayoutDashboard,
  Pencil,
  Trash2,
  Lock,
  Loader2,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useCourseDetails } from '../hooks/useCourseDetails';
import { useCourseActions } from '../hooks/useCourseActions';
import { YouTubeAutoPlayer } from '../components/YouTubeAutoPlayer';
import { LessonPlaylist } from '../components/LessonPlaylist';
import { LessonDiscussionTab } from '../components/LessonDiscussionTab';
import { ProgressBar } from '../components/ProgressBar';
import { EditCourseForm } from '../components/EditCourseForm';
import { LessonModal } from '../components/LessonModal';
import type { LessonData, LessonTabType } from '../types';

interface CourseLocationState {
  openEdit?: boolean;
}

interface LessonFormData {
  title: string;
  video_url: string;
  content: string;
}

const EMPTY_LESSON_FORM: LessonFormData = {
  title: '',
  video_url: '',
  content: '',
};

export const CourseDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const locationState = location.state as CourseLocationState | null;
  const user = useAuthStore((state) => state.user);

  const rawLessonParam = searchParams.get('lesson');
  const preferredLessonId = rawLessonParam ? Number(rawLessonParam) : null;
  const validPreferredId =
    preferredLessonId && Number.isFinite(preferredLessonId) ? preferredLessonId : null;

  const rawTabParam = searchParams.get('tab');
  const preferredTab: LessonTabType | null =
    rawTabParam === 'discussion' || rawTabParam === 'notes' ? rawTabParam : null;

  const {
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
  } = useCourseDetails(
    id,
    user?.role,
    locationState?.openEdit,
    validPreferredId,
    preferredTab
  );

  const numericCourseId = id ? Number(id) : 0;

  const { isLiked, likesCount, isLikeLoading, toggleLike } = useCourseActions(
    numericCourseId,
    Boolean(course?.is_liked_by_user),
    course?.total_likes ?? course?.likes_count ?? 0
  );

  const [activeTab, setActiveTab] = useState<LessonTabType>('notes');
  const [watchedPercent, setWatchedPercent] = useState<number>(0);
  const [commentsCount, setCommentsCount] = useState<number>(
    course?.comments_count ?? 0
  );

  const [isLessonModalOpen, setIsLessonModalOpen] = useState<boolean>(false);
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [lessonFormData, setLessonFormData] = useState<LessonFormData>(EMPTY_LESSON_FORM);

  useEffect(() => {
    setActiveTab(restoredTab);
  }, [restoredTab]);

  useEffect(() => {
    if (typeof course?.comments_count === 'number') {
      setCommentsCount(course.comments_count);
    }
  }, [course?.comments_count]);

  const handleSelectLesson = useCallback(
    (lesson: LessonData) => {
      setActiveLesson(lesson);
      setWatchedPercent(lesson.is_completed ? 100 : 0);
      recordLastPosition(lesson.id, activeTab);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('lesson', String(lesson.id));
          next.set('tab', activeTab);
          return next;
        },
        { replace: true }
      );
    },
    [setActiveLesson, recordLastPosition, activeTab, setSearchParams]
  );

  const handleTabChange = useCallback(
    (nextTab: LessonTabType) => {
      setActiveTab(nextTab);
      if (activeLesson) {
        recordLastPosition(activeLesson.id, nextTab);
      }
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (activeLesson) {
            next.set('lesson', String(activeLesson.id));
          }
          next.set('tab', nextTab);
          return next;
        },
        { replace: true }
      );
    },
    [activeLesson, recordLastPosition, setSearchParams]
  );

  const activeIndex = activeLesson
    ? lessons.findIndex((l) => l.id === activeLesson.id)
    : -1;

  const prevLesson = activeIndex > 0 ? lessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < lessons.length - 1
      ? lessons[activeIndex + 1]
      : null;

  const handleOpenAddLesson = () => {
    setEditingLessonId(null);
    setLessonFormData(EMPTY_LESSON_FORM);
    setIsLessonModalOpen(true);
  };

  const handleOpenEditLesson = (lesson: LessonData) => {
    setEditingLessonId(lesson.id);
    setLessonFormData({
      title: lesson.title,
      video_url: lesson.video_url || '',
      content: lesson.content || '',
    });
    setIsLessonModalOpen(true);
  };

  const handleDeleteLessonClick = (e: React.MouseEvent, lessonId: number) => {
    e.stopPropagation();
    void deleteLesson(lessonId);
  };

  const handleSaveLesson = async (data: LessonFormData) => {
    const success = await saveLesson(editingLessonId, data);
    if (success) setIsLessonModalOpen(false);
  };

  const handleAutoComplete = useCallback(
    (lessonId: number) => {
      void completeLesson(lessonId);
    },
    [completeLesson]
  );

  const isAdmin = user?.role === 'admin';
  const isStudent = user?.role === 'student';
  const canAutoComplete = Boolean(isStudent && isEnrolled);
  const backTarget = isAdmin ? '/admin' : '/my-learning';
  const backLabel = isAdmin ? 'Back to Admin Studio' : 'Back to My Learning';

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-72 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="aspect-video w-full rounded-2xl border border-zinc-200 bg-zinc-200/70 dark:border-zinc-800 dark:bg-zinc-800/70" />
            <div className="h-24 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
            <div className="h-48 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
          </div>
          <div className="h-96 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          <Lock className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          {error || 'Course not found.'}
        </h1>
        <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
          Return to the catalog or your enrolled courses to continue learning.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="inline-flex h-9 items-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Back to Courses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-5 lg:flex-row lg:items-center dark:border-zinc-800">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigate(backTarget)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{backLabel}</span>
          </button>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
              {course.title}
            </h1>
            {course.category && (
              <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {course.category}
              </span>
            )}
            {course.level && (
              <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                {course.level}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          {isStudent && (
            <div className="w-full sm:w-56">
              <ProgressBar value={progressPercentage} size="sm" />
            </div>
          )}

          {isAdmin && !isEditingCourse && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <LayoutDashboard className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Manage in Studio</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditingCourse(true)}
                disabled={isSubmitting}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => void deleteCourse()}
                disabled={isSubmitting}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/70"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {isStudent && !isEnrolled && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/25">
          <div className="text-sm">
            <p className="font-medium text-zinc-950 dark:text-zinc-50">
              You&apos;re previewing this course
            </p>
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              Enroll to track automatic lesson completion and save your learning progress.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void enrollInCourse()}
            disabled={isEnrolling}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {isEnrolling ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <UserPlus className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>Enroll in this course</span>
          </button>
        </div>
      )}

      {isEditingCourse ? (
        <EditCourseForm
          course={course}
          isSubmitting={isSubmitting}
          onUpdate={updateCourse}
          onCancel={exitEditMode}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {activeLesson ? (
              <>
                <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="aspect-video w-full bg-zinc-950">
                    <YouTubeAutoPlayer
                      lessonId={activeLesson.id}
                      videoUrl={activeLesson.video_url}
                      title={activeLesson.title}
                      isCompleted={Boolean(activeLesson.is_completed)}
                      canAutoComplete={canAutoComplete}
                      onAutoComplete={handleAutoComplete}
                      onProgressUpdate={setWatchedPercent}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
                    {activeLesson.is_completed ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>Completed</span>
                      </span>
                    ) : isAdmin ? (
                      <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Admin preview mode — progress tracking disabled</span>
                      </span>
                    ) : !isEnrolled ? (
                      <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Enroll to enable automatic completion at 90% watched</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                        <Sparkles
                          className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400"
                          strokeWidth={1.75}
                        />
                        <span>Auto-completes at 90% watched</span>
                      </span>
                    )}

                    <span className="font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
                      {activeLesson.is_completed ? '100% watched' : `${watchedPercent}% watched`}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold tracking-wider text-indigo-600 uppercase tabular-nums dark:text-indigo-400">
                        Lesson {String(Math.max(activeIndex + 1, 1)).padStart(2, '0')}
                      </span>
                      <h2 className="mt-1 text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
                        {activeLesson.title}
                      </h2>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleLike(user?.role)}
                        disabled={isLikeLoading || !user?.role}
                        aria-label={isLiked ? 'Unlike course' : 'Like course'}
                        className={[
                          'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium tabular-nums transition-colors',
                          isLiked
                            ? 'border-rose-200 bg-rose-50/70 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-400'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800',
                        ].join(' ')}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`}
                          strokeWidth={1.75}
                        />
                        <span>{likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => prevLesson && handleSelectLesson(prevLesson)}
                        disabled={!prevLesson}
                        aria-label="Previous lesson"
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                        <span className="hidden sm:inline">Previous</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => nextLesson && handleSelectLesson(nextLesson)}
                        disabled={!nextLesson}
                        aria-label="Next lesson"
                        className="inline-flex h-9 items-center gap-1 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                      >
                        <span className="hidden sm:inline">Next</span>
                        <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex border-b border-zinc-200 px-4 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => handleTabChange('notes')}
                      className={[
                        'inline-flex items-center gap-2 border-b-2 px-3 py-3.5 text-sm font-medium transition-colors',
                        activeTab === 'notes'
                          ? 'border-indigo-600 text-zinc-950 dark:border-indigo-500 dark:text-zinc-50'
                          : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
                      ].join(' ')}
                    >
                      <FileText className="h-4 w-4" strokeWidth={1.75} />
                      <span>Lesson Notes</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTabChange('discussion')}
                      className={[
                        'inline-flex items-center gap-2 border-b-2 px-3 py-3.5 text-sm font-medium transition-colors',
                        activeTab === 'discussion'
                          ? 'border-indigo-600 text-zinc-950 dark:border-indigo-500 dark:text-zinc-50'
                          : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
                      ].join(' ')}
                    >
                      <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
                      <span>Discussion</span>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-400">
                        {commentsCount}
                      </span>
                    </button>
                  </div>

                  <div className="p-5 sm:p-6">
                    {activeTab === 'notes' ? (
                      activeLesson.content ? (
                        <div className="text-sm leading-relaxed text-zinc-700 whitespace-pre-line dark:text-zinc-300">
                          {activeLesson.content}
                        </div>
                      ) : (
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                          No notes attached to this lesson.
                        </p>
                      )
                    ) : (
                      <LessonDiscussionTab
                        courseId={course.id}
                        canComment={Boolean(user)}
                        onCommentCountChange={setCommentsCount}
                      />
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  No lessons published yet for this course
                </p>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {isAdmin
                    ? 'Use the Add button in the curriculum panel to publish the first lesson.'
                    : 'Check back soon as new lessons are added to this course.'}
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                About this course
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {course.description}
              </p>
              {course.tech_stack && course.tech_stack.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {course.tech_stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4">
            <LessonPlaylist
              lessons={lessons}
              activeLesson={activeLesson}
              progressPercentage={progressPercentage}
              completedCount={completedLessonsCount}
              totalCount={totalLessonsCount}
              userRole={user?.role}
              onLessonSelect={handleSelectLesson}
              onAddClick={handleOpenAddLesson}
              onEditClick={handleOpenEditLesson}
              onDeleteClick={handleDeleteLessonClick}
            />
          </div>
        </div>
      )}

      {isLessonModalOpen && (
        <LessonModal
          isOpen={isLessonModalOpen}
          lessonId={editingLessonId}
          initialData={lessonFormData}
          isSubmitting={isSubmitting}
          onSave={handleSaveLesson}
          onClose={() => setIsLessonModalOpen(false)}
        />
      )}
    </div>
  );
};

export default CourseDetails;