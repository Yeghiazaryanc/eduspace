import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutGrid,
  Layout,
  Server,
  Network,
  Container,
  Cpu,
  Search,
  X,
  SearchX,
  AlertCircle,
  RotateCcw,
  LayoutDashboard,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import {
  useExploreCourses,
  type CategoryFilter,
  type LevelFilter,
} from '../hooks/useExploreCourses';
import { CourseCard } from '../components/CourseCard';
import { CourseCardSkeleton } from '../components/CourseCardSkeleton';

const CATEGORY_TABS: Array<{
  value: CategoryFilter;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { value: 'All', label: 'All', icon: LayoutGrid },
  { value: 'Frontend', label: 'Frontend', icon: Layout },
  { value: 'Backend', label: 'Backend', icon: Server },
  { value: 'System Design', label: 'System Design', icon: Network },
  { value: 'DevOps', label: 'DevOps', icon: Container },
  { value: 'CS Core', label: 'CS Core', icon: Cpu },
];

const LEVEL_OPTIONS: Array<{ value: LevelFilter; label: string }> = [
  { value: 'All', label: 'All Levels' },
  { value: 'Beginner', label: 'Beginner' },
  { value: 'Intermediate', label: 'Intermediate' },
  { value: 'Advanced', label: 'Advanced' },
];

const SKELETON_ITEMS = [1, 2, 3, 4, 5, 6];

export const ExploreCourses: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const isAdmin = user?.role === 'admin';

  const {
    courses,
    enrolledIds,
    enrollingIds,
    isLoading,
    error,
    category,
    setCategory,
    level,
    setLevel,
    searchInput,
    setSearchInput,
    hasActiveFilters,
    resetFilters,
    retry,
    enroll,
  } = useExploreCourses(isAuthenticated, user?.role);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-zinc-50 transition-colors dark:bg-zinc-950">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
              Explore Courses
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-zinc-500 sm:text-base dark:text-zinc-400">
              Structured engineering courses covering frontend architecture, backend systems, and DevOps.
            </p>
          </div>

          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded-lg border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 sm:self-auto dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
            >
              <LayoutDashboard className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              <span>Go to Admin Studio</span>
            </Link>
          )}
        </div>

        {/* Շարք 1 — Category Filter Pills */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORY_TABS.map(({ value, label, icon: Icon }) => {
            const isActive = category === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                className={[
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-transparent bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-950'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-50',
                ].join(' ')}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Շարք 2 — Search Bar + Level Filter + Results Count */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by course title, topic, or stack..."
              aria-label="Search courses"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white pr-9 pl-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {/* Level Select + Count + Clear all */}
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as LevelFilter)}
              aria-label="Filter by difficulty level"
              className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20"
            >
              {LEVEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-3">
              {!isLoading && !error && (
                <span className="text-xs font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
                  {courses.length} {courses.length === 1 ? 'course' : 'courses'}
                </span>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Course Grid / Loading / Error / Empty States */}
        <section className="mt-8">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {SKELETON_ITEMS.map((item) => (
                <CourseCardSkeleton key={item} />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400">
                <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                Failed to load courses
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
          ) : courses.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500">
                <SearchX className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                No courses match your filters
              </h2>
              <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                Try adjusting your search query, category, or difficulty level to explore available courses.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 inline-flex h-9 items-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  isEnrolled={enrolledIds.has(course.id)}
                  isEnrolling={enrollingIds.has(course.id)}
                  onEnroll={enroll}
                  userRole={user?.role}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default ExploreCourses;