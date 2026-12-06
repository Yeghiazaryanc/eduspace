import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import type { Course, CourseCategory, CourseLevel } from '../types';
import type { CourseFormValues } from '../hooks/useAdminStudio';

interface AdminCourseModalProps {
  isOpen: boolean;
  course: Course | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (courseId: number | null, values: CourseFormValues) => Promise<boolean>;
}

const CATEGORIES: CourseCategory[] = [
  'Frontend',
  'Backend',
  'System Design',
  'DevOps',
  'CS Core',
];

const LEVELS: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const buildInitialValues = (course: Course | null): CourseFormValues => ({
  title: course?.title ?? '',
  description: course?.description ?? '',
  category: course?.category ?? 'Backend',
  level: course?.level ?? 'Intermediate',
  duration_hours:
    course?.duration_hours !== undefined ? String(course.duration_hours) : '10.0',
  tech_stack_input: (course?.tech_stack ?? []).join(', '),
});

export const AdminCourseModal: React.FC<AdminCourseModalProps> = ({
  isOpen,
  course,
  isSaving,
  onClose,
  onSave,
}) => {
  const [values, setValues] = useState<CourseFormValues>(() =>
    buildInitialValues(course)
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setValues(buildInitialValues(course));
    setValidationError(null);
  }, [course, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const isEditing = course !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.title.trim() || !values.description.trim()) {
      setValidationError('Title and description are required.');
      return;
    }

    const parsedHours = Number(values.duration_hours);
    if (!Number.isFinite(parsedHours) || parsedHours <= 0 || parsedHours > 999.9) {
      setValidationError('Duration must be greater than 0 and up to 999.9 hours.');
      return;
    }

    setValidationError(null);
    const ok = await onSave(course ? course.id : null, values);
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-course-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <h2
              id="admin-course-modal-title"
              className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              {isEditing ? 'Edit Course' : 'Create Course'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {isEditing
                ? 'Update course metadata, stack tags, and curriculum details.'
                : 'Publish a new structured course to the EduSpace catalog.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          {validationError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400">
              {validationError}
            </div>
          )}

          <div>
            <label
              htmlFor="studio-course-title"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Title
            </label>
            <input
              id="studio-course-title"
              type="text"
              required
              value={values.title}
              onChange={(e) => setValues((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Distributed Systems & Consensus"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-indigo-500 dark:focus:bg-zinc-900 dark:focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="studio-course-description"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Description
            </label>
            <textarea
              id="studio-course-description"
              required
              rows={3}
              value={values.description}
              onChange={(e) =>
                setValues((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Concise overview of what engineers will build and learn..."
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-indigo-500 dark:focus:bg-zinc-900 dark:focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="studio-course-category"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Category
              </label>
              <select
                id="studio-course-category"
                value={values.category}
                onChange={(e) =>
                  setValues((p) => ({
                    ...p,
                    category: e.target.value as CourseCategory,
                  }))
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-indigo-500 dark:focus:bg-zinc-900"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="studio-course-level"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Level
              </label>
              <select
                id="studio-course-level"
                value={values.level}
                onChange={(e) =>
                  setValues((p) => ({
                    ...p,
                    level: e.target.value as CourseLevel,
                  }))
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-indigo-500 dark:focus:bg-zinc-900"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="studio-course-duration"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Duration (hours)
              </label>
              <input
                id="studio-course-duration"
                type="number"
                step="0.5"
                min="0.5"
                max="999.9"
                required
                value={values.duration_hours}
                onChange={(e) =>
                  setValues((p) => ({ ...p, duration_hours: e.target.value }))
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 tabular-nums focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-indigo-500 dark:focus:bg-zinc-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="studio-course-stack"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Tech Stack (comma-separated)
            </label>
            <input
              id="studio-course-stack"
              type="text"
              value={values.tech_stack_input}
              onChange={(e) =>
                setValues((p) => ({ ...p, tech_stack_input: e.target.value }))
              }
              placeholder="Node.js, Express, PostgreSQL"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-indigo-500 dark:focus:bg-zinc-900 dark:focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-wait disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
              <span>{isEditing ? 'Save Changes' : 'Create Course'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};