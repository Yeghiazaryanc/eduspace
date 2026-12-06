import React from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  PlayCircle,
} from 'lucide-react';
import { ProgressBar } from './ProgressBar';
import type { LessonData } from '../types';

interface LessonPlaylistProps {
  lessons: LessonData[];
  activeLesson: LessonData | null;
  progressPercentage: number;
  completedCount: number;
  totalCount: number;
  userRole?: string;
  onLessonSelect: (lesson: LessonData) => void;
  onAddClick: () => void;
  onEditClick: (lesson: LessonData) => void;
  onDeleteClick: (e: React.MouseEvent, lessonId: number) => void;
}

export const LessonPlaylist: React.FC<LessonPlaylistProps> = ({
  lessons,
  activeLesson,
  progressPercentage,
  completedCount,
  totalCount,
  userRole,
  onLessonSelect,
  onAddClick,
  onEditClick,
  onDeleteClick,
}) => {
  const isAdmin = userRole === 'admin';

  return (
    <div className="flex max-h-[82vh] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 lg:sticky lg:top-20">
      {/* Curriculum Header + Progress */}
      <div className="border-b border-zinc-200 p-4 sm:p-5 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Course Curriculum
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              {completedCount}/{totalCount} completed
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onAddClick}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Add</span>
            </button>
          )}
        </div>

        <div className="mt-3.5">
          <ProgressBar value={progressPercentage} showLabel={false} size="sm" />
        </div>
      </div>

      {/* Lessons List */}
      <div className="flex-1 overflow-y-auto p-2">
        {lessons.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No lessons published yet for this course.
          </div>
        ) : (
          <div className="space-y-1">
            {lessons.map((lesson, index) => {
              const isCurrent = activeLesson?.id === lesson.id;
              const isDone = Boolean(lesson.is_completed);
              const formattedIndex = String(index + 1).padStart(2, '0');

              return (
                <div
                  key={lesson.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onLessonSelect(lesson)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onLessonSelect(lesson);
                    }
                  }}
                  className={[
                    'group flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors',
                    isCurrent
                      ? 'border-indigo-200/80 bg-indigo-50/70 dark:border-indigo-800/60 dark:bg-indigo-950/30'
                      : 'border-transparent hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50',
                  ].join(' ')}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {isDone ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                        strokeWidth={2}
                      />
                    ) : isCurrent ? (
                      <PlayCircle
                        className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-[11px] font-medium text-zinc-500 tabular-nums dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                        {formattedIndex}
                      </span>
                    )}

                    <span
                      className={[
                        'line-clamp-1 text-sm font-medium',
                        isCurrent
                          ? 'text-zinc-950 dark:text-zinc-50'
                          : isDone
                            ? 'text-zinc-700 dark:text-zinc-300'
                            : 'text-zinc-600 dark:text-zinc-400',
                      ].join(' ')}
                    >
                      {lesson.title}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditClick(lesson);
                        }}
                        aria-label={`Edit ${lesson.title}`}
                        title="Edit Lesson"
                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => onDeleteClick(e, lesson.id)}
                        aria-label={`Delete ${lesson.title}`}
                        title="Delete Lesson"
                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};