import React from 'react';

export const CourseCardSkeleton: React.FC = () => {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white animate-pulse dark:border-zinc-800 dark:bg-zinc-900">
      {/* Banner Skeleton */}
      <div className="flex h-28 items-center border-b border-zinc-100 bg-zinc-100/80 px-5 dark:border-zinc-800/80 dark:bg-zinc-800/50">
        <div className="h-12 w-12 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      </div>

      {/* Body Skeleton */}
      <div className="flex flex-1 flex-col p-5">
        {/* Badges */}
        <div className="flex items-center gap-2">
          <div className="h-5 w-16 rounded-md bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-20 rounded-md bg-zinc-100 dark:bg-zinc-800/70" />
        </div>

        {/* Title */}
        <div className="mt-3.5 h-5 w-4/5 rounded bg-zinc-200 dark:bg-zinc-800" />

        {/* 2-line Description */}
        <div className="mt-2.5 space-y-2">
          <div className="h-3.5 w-full rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="h-3.5 w-5/6 rounded bg-zinc-100 dark:bg-zinc-800/70" />
        </div>

        {/* Tech Stack Pills */}
        <div className="mt-4 flex items-center gap-1.5">
          <div className="h-5 w-14 rounded-md bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="h-5 w-16 rounded-md bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="h-5 w-14 rounded-md bg-zinc-100 dark:bg-zinc-800/70" />
        </div>

        {/* Metrics Row */}
        <div className="mt-auto flex items-center gap-4 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
          <div className="h-3.5 w-16 rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="h-3.5 w-10 rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="h-3.5 w-10 rounded bg-zinc-100 dark:bg-zinc-800/70" />
        </div>

        {/* Action Button */}
        <div className="mt-4 h-10 w-full rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
};