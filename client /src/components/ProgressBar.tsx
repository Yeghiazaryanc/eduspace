import React from 'react';

interface ProgressBarProps {
  value: number;
  showLabel?: boolean;
  size?: 'sm' | 'md';
  completedText?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  showLabel = true,
  size = 'md',
  completedText,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(Number.isFinite(value) ? value : 0)));
  const isCompleted = clamped === 100;

  const trackHeight = size === 'sm' ? 'h-1.5' : 'h-2';
  const fillColor = isCompleted
    ? 'bg-emerald-600 dark:bg-emerald-500'
    : 'bg-indigo-600 dark:bg-indigo-500';

  return (
    <div className="w-full">
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-zinc-500 dark:text-zinc-400">
            {completedText ?? (isCompleted ? 'Completed' : 'Progress')}
          </span>
          <span
            className={
              isCompleted
                ? 'font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'
                : 'font-medium text-zinc-900 tabular-nums dark:text-zinc-100'
            }
          >
            {clamped}%
          </span>
        </div>
      )}

      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800 ${trackHeight}`}
      >
        <div
          className={`${fillColor} h-full rounded-full transition-all duration-300`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};