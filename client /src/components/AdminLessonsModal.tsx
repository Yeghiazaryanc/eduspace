import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Video,
} from 'lucide-react';
import type { Course, LessonData } from '../types';
import type { LessonFormValues } from '../hooks/useAdminStudio';

interface AdminLessonsModalProps {
  course: Course | null;
  lessons: LessonData[];
  isLoading: boolean;
  isSaving: boolean;
  deletingLessonId: number | null;
  onClose: () => void;
  onSaveLesson: (
    editingLessonId: number | null,
    values: LessonFormValues
  ) => Promise<boolean>;
  onDeleteLesson: (lessonId: number) => Promise<void>;
}

const emptyLessonForm = (nextOrder: number): LessonFormValues => ({
  title: '',
  video_url: '',
  content: '',
  order_index: String(nextOrder),
});

export const AdminLessonsModal: React.FC<AdminLessonsModalProps> = ({
  course,
  lessons,
  isLoading,
  isSaving,
  deletingLessonId,
  onClose,
  onSaveLesson,
  onDeleteLesson,
}) => {
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [formValues, setFormValues] = useState<LessonFormValues>(() =>
    emptyLessonForm(1)
  );
  const [showForm, setShowForm] = useState<boolean>(false);

  const computeNextOrder = () =>
    lessons.reduce((max, l) => Math.max(max, l.order_index), 0) + 1;

  useEffect(() => {
    setEditingLessonId(null);
    setShowForm(false);
    setFormValues(emptyLessonForm(1));
  }, [course?.id]);

  useEffect(() => {
    if (!course) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [course, isSaving, onClose]);

  if (!course) return null;

  const startCreate = () => {
    setEditingLessonId(null);
    setFormValues(emptyLessonForm(computeNextOrder()));
    setShowForm(true);
  };

  const startEdit = (lesson: LessonData) => {
    setEditingLessonId(lesson.id);
    setFormValues({
      title: lesson.title,
      video_url: lesson.video_url ?? '',
      content: lesson.content ?? '',
      order_index: String(lesson.order_index ?? 1),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formValues.title.trim()) return;
    const ok = await onSaveLesson(editingLessonId, formValues);
    if (ok) {
      setShowForm(false);
      setEditingLessonId(null);
      setFormValues(emptyLessonForm(computeNextOrder()));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-lessons-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h2
              id="admin-lessons-modal-title"
              className="truncate text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              Curriculum — {course.title}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'} in course
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!showForm && (
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Add Lesson</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              aria-label="Close curriculum manager"
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {showForm && (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="space-y-3.5 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {editingLessonId !== null ? 'Edit Lesson' : 'New Lesson'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label
                    htmlFor="lesson-form-title"
                    className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Lesson Title
                  </label>
                  <input
                    id="lesson-form-title"
                    type="text"
                    required
                    value={formValues.title}
                    onChange={(e) =>
                      setFormValues((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="e.g., Connection Pooling & Transactions"
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lesson-form-order"
                    className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Order
                  </label>
                  <input
                    id="lesson-form-order"
                    type="number"
                    min="0"
                    value={formValues.order_index}
                    onChange={(e) =>
                      setFormValues((p) => ({ ...p, order_index: e.target.value }))
                    }
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 tabular-nums focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="lesson-form-video"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  YouTube Video URL
                </label>
                <input
                  id="lesson-form-video"
                  type="url"
                  value={formValues.video_url}
                  onChange={(e) =>
                    setFormValues((p) => ({ ...p, video_url: e.target.value }))
                  }
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50"
                />
              </div>

              <div>
                <label
                  htmlFor="lesson-form-content"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Lesson Notes (Markdown / Text)
                </label>
                <textarea
                  id="lesson-form-content"
                  rows={3}
                  value={formValues.content}
                  onChange={(e) =>
                    setFormValues((p) => ({ ...p, content: e.target.value }))
                  }
                  placeholder="Key engineering notes and takeaways..."
                  className="w-full resize-none rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={isSaving}
                  className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  {isSaving && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  )}
                  <span>{editingLessonId !== null ? 'Update Lesson' : 'Save Lesson'}</span>
                </button>
              </div>
            </form>
          )}

          {isLoading ? (
            <div className="space-y-2.5 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl border border-zinc-200/80 bg-zinc-100/60 dark:border-zinc-800 dark:bg-zinc-800/40"
                />
              ))}
            </div>
          ) : lessons.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 py-10 text-center dark:border-zinc-800">
              <Video className="h-5 w-5 text-zinc-400" strokeWidth={1.75} />
              <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                No lessons yet
              </p>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Click &ldquo;Add Lesson&rdquo; to create the first lesson for this course.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-200/80 rounded-xl border border-zinc-200 dark:divide-zinc-800/80 dark:border-zinc-800">
              {lessons.map((lesson, idx) => {
                const isRemoving = deletingLessonId === lesson.id;
                return (
                  <div
                    key={lesson.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-600 tabular-nums dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-950 dark:text-zinc-50">
                          {lesson.title}
                        </p>
                        {lesson.video_url && (
                          <p className="truncate text-xs text-zinc-400 dark:text-zinc-500">
                            {lesson.video_url}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(lesson)}
                        aria-label={`Edit ${lesson.title}`}
                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteLesson(lesson.id)}
                        disabled={isRemoving}
                        aria-label={`Delete ${lesson.title}`}
                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        {isRemoving ? (
                          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                        ) : (
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};