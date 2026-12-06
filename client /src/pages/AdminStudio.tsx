import React, { useState, useMemo } from 'react';
import {
  Plus,
  BookOpen,
  Users,
  Video,
  GraduationCap,
  Search,
  X,
  ListVideo,
  Pencil,
  Trash2,
  FolderOpen,
  SearchX,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { useAdminStudio } from '../hooks/useAdminStudio';
import { AdminCourseModal } from '../components/AdminCourseModal';
import { AdminDeleteCourseModal } from '../components/AdminDeleteCourseModal';
import { AdminLessonsModal } from '../components/AdminLessonsModal';
import type { Course, CourseCategory } from '../types';

type StudioCategoryFilter = 'All' | CourseCategory;

const CATEGORIES: StudioCategoryFilter[] = [
  'All',
  'Frontend',
  'Backend',
  'System Design',
  'DevOps',
  'CS Core',
];

export const AdminStudio: React.FC = () => {
  const {
    courses,
    stats,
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
  } = useAdminStudio();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] =
    useState<StudioCategoryFilter>('All');

  const [courseModalOpen, setCourseModalOpen] = useState<boolean>(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  const filteredCourses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return courses.filter((course) => {
      if (selectedCategory !== 'All' && course.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;

      const inTitle = course.title.toLowerCase().includes(q);
      const inDesc = course.description.toLowerCase().includes(q);
      const inStack = (course.tech_stack ?? []).some((t) =>
        t.toLowerCase().includes(q)
      );
      return inTitle || inDesc || inStack;
    });
  }, [courses, searchTerm, selectedCategory]);

  const handleOpenCreate = () => {
    setEditingCourse(null);
    setCourseModalOpen(true);
  };

  const handleOpenEdit = (course: Course) => {
    setEditingCourse(course);
    setCourseModalOpen(true);
  };

  const kpiCards = [
    {
      label: 'Total Courses',
      value: stats.total_courses,
      icon: BookOpen,
    },
    {
      label: 'Total Students',
      value: stats.total_students,
      icon: Users,
    },
    {
      label: 'Total Lessons',
      value: stats.total_lessons,
      icon: Video,
    },
    {
      label: 'Active Enrollments',
      value: stats.total_enrollments,
      icon: GraduationCap,
    },
  ];

  const hasFilter = selectedCategory !== 'All' || searchTerm.trim() !== '';

  return (
    <div className="space-y-6">
      {/* Page Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Manage courses, curriculum lessons, and platform metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 sm:self-auto dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Create Course</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>{label}</span>
              <Icon className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            </div>
            {isLoading ? (
              <div className="mt-2.5 h-7 w-16 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            ) : (
              <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-zinc-50">
                {value}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col justify-between gap-3 pt-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter courses by title or stack..."
            aria-label="Filter courses"
            className="h-9 w-full rounded-lg border border-zinc-200 bg-white pr-8 pl-9 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear filter"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <select
          value={selectedCategory}
          onChange={(e) =>
            setSelectedCategory(e.target.value as StudioCategoryFilter)
          }
          aria-label="Filter by category"
          className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-indigo-500"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Main Content: Loading / Error / Empty / Data Table + Mobile Cards */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <AlertCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" strokeWidth={1.75} />
          <h2 className="mt-2 text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Unable to load studio
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          {hasFilter ? (
            <>
              <SearchX className="h-6 w-6 text-zinc-400" strokeWidth={1.75} />
              <h2 className="mt-2 text-base font-semibold text-zinc-950 dark:text-zinc-50">
                No matching courses
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Try clearing your search or category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('All');
                }}
                className="mt-4 inline-flex h-9 items-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950"
              >
                Reset Filters
              </button>
            </>
          ) : (
            <>
              <FolderOpen className="h-6 w-6 text-zinc-400" strokeWidth={1.75} />
              <h2 className="mt-2 text-base font-semibold text-zinc-950 dark:text-zinc-50">
                No courses created yet
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Create your first course to start adding lessons and enrolling students.
              </p>
              <button
                type="button"
                onClick={handleOpenCreate}
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                <span>Create Course</span>
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Data Table (>= md) */}
          <div className="hidden overflow-hidden rounded-2xl border border-zinc-200 bg-white md:block dark:border-zinc-800 dark:bg-zinc-900">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-400">
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-4 py-3.5">Category &amp; Level</th>
                    <th className="px-4 py-3.5">Lessons</th>
                    <th className="px-4 py-3.5">Students</th>
                    <th className="px-4 py-3.5">Duration</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80 text-sm dark:divide-zinc-800/80">
                  {filteredCourses.map((course) => {
                    const stack = (course.tech_stack ?? []).slice(0, 3);
                    const students = course.students_count ?? course.enrolled_count ?? 0;
                    const lessonsCount = course.lessons_count ?? 0;
                    const duration = course.duration_hours ?? 10;

                    return (
                      <tr
                        key={course.id}
                        className="transition-colors hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30"
                      >
                        <td className="max-w-md px-5 py-4">
                          <p className="font-medium text-zinc-950 dark:text-zinc-50">
                            {course.title}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">
                            {course.description}
                          </p>
                          {stack.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {stack.map((tech) => (
                                <span
                                  key={tech}
                                  className="rounded border border-zinc-200 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                              {course.category ?? 'Backend'}
                            </span>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400">
                              {course.level ?? 'Intermediate'}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-zinc-700 tabular-nums dark:text-zinc-300">
                          {lessonsCount}
                        </td>

                        <td className="px-4 py-4 text-zinc-700 tabular-nums dark:text-zinc-300">
                          {students}
                        </td>

                        <td className="px-4 py-4 text-zinc-700 tabular-nums dark:text-zinc-300">
                          {duration}h
                        </td>

                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void openLessonsManager(course)}
                              aria-label={`Manage lessons for ${course.title}`}
                              title="Manage Lessons"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                            >
                              <ListVideo className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>Lessons</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEdit(course)}
                              aria-label={`Edit ${course.title}`}
                              title="Edit Course"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>

                            <button
                              type="button"
                              onClick={() => setCourseToDelete(course)}
                              aria-label={`Delete ${course.title}`}
                              title="Delete Course"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {filteredCourses.map((course) => {
              const students = course.students_count ?? course.enrolled_count ?? 0;
              const lessonsCount = course.lessons_count ?? 0;
              const duration = course.duration_hours ?? 10;

              return (
                <div
                  key={course.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {course.category ?? 'Backend'}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {course.level ?? 'Intermediate'}
                    </span>
                  </div>

                  <h3 className="mt-2 font-semibold text-zinc-950 dark:text-zinc-50">
                    {course.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                    {course.description}
                  </p>

                  <div className="mt-3 flex items-center gap-4 border-t border-zinc-100 pt-3 text-xs text-zinc-500 tabular-nums dark:border-zinc-800/80 dark:text-zinc-400">
                    <span>{lessonsCount} lessons</span>
                    <span>{students} students</span>
                    <span>{duration}h</span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void openLessonsManager(course)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      <ListVideo className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Lessons</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(course)}
                      aria-label={`Edit ${course.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCourseToDelete(course)}
                      aria-label={`Delete ${course.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-rose-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modals */}
      <AdminCourseModal
        isOpen={courseModalOpen}
        course={editingCourse}
        isSaving={isSavingCourse}
        onClose={() => {
          setCourseModalOpen(false);
          setEditingCourse(null);
        }}
        onSave={saveCourse}
      />

      <AdminDeleteCourseModal
        course={courseToDelete}
        isDeleting={isDeletingCourse}
        onClose={() => setCourseToDelete(null)}
        onConfirm={deleteCourse}
      />

      <AdminLessonsModal
        course={activeLessonsCourse}
        lessons={lessons}
        isLoading={isLoadingLessons}
        isSaving={isSavingLesson}
        deletingLessonId={deletingLessonId}
        onClose={closeLessonsManager}
        onSaveLesson={saveLesson}
        onDeleteLesson={deleteLesson}
      />
    </div>
  );
};

export default AdminStudio;