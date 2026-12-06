import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { CourseCard } from '../components/CourseCard';
import { useDashboard } from '../hooks/useDashboard';
import { CourseCardSkeleton } from '../components/CourseCardSkeleton';

const ENROLLED_SKELETONS = [1, 2, 3];
const AVAILABLE_SKELETONS = [1, 2, 3, 4];

export const Dashboard: React.FC = () => {
    const user = useAuthStore((state) => state.user);

    const isAdmin = user?.role === 'admin';
    const isStudent = user?.role === 'student';

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');

    const {
        isLoading,
        searchTerm,
        setSearchTerm,
        myEnrolledCourses,
        unEnrolledCourses,
        isCreating,
        createCourse,
        enroll,
        unenroll,
    } = useDashboard(user?.role);

    const handleCreateCourse = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !description.trim()) return;

        createCourse(title, description, () => {
            setTitle('');
            setDescription('');
        });
    };

    const availableCoursesGridClass = isAdmin
        ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

    return (
        <div className="space-y-8">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden transition-colors duration-200">
                <div className="p-10 bg-gradient-to-r from-blue-600 to-indigo-700 flex justify-between items-center" />
            </div>

            {isStudent && (
                <section className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-blue-200 dark:border-blue-900/50 p-6 transition-colors duration-200">
                    <h2 className="text-xl font-bold text-blue-900 dark:text-blue-400 mb-4 flex items-center">
                        <span className="mr-2" aria-hidden="true">
                            📚
                        </span>
                        My Enrolled Courses ({isLoading ? '...' : myEnrolledCourses.length})
                    </h2>

                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {ENROLLED_SKELETONS.map((n) => (
                                <CourseCardSkeleton key={n} />
                            ))}
                        </div>
                    ) : myEnrolledCourses.length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400 text-sm">
                            You are not enrolled in any courses yet. Choose from the list below!
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {myEnrolledCourses.map((course) => (
                                <CourseCard
                                    key={course.id}
                                    course={course}
                                    isEnrolled={true}
                                    onUnenroll={unenroll}
                                    userRole={user?.role}
                                />
                            ))}
                        </div>
                    )}
                </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {isAdmin && (
                    <aside className="lg:col-span-1">
                        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-purple-200 dark:border-purple-900/50 overflow-hidden sticky top-24 transition-colors duration-200">
                            <div className="bg-purple-50 dark:bg-purple-900/30 px-6 py-4 border-b border-purple-100 dark:border-purple-800/50">
                                <h2 className="text-lg font-bold text-purple-900 dark:text-purple-300 flex items-center">
                                    <span className="mr-2" aria-hidden="true">
                                        🛡️
                                    </span>
                                    Create Course
                                </h2>
                            </div>
                            <div className="p-6">
                                <form onSubmit={handleCreateCourse} className="space-y-4">
                                    <div>
                                        <label
                                            htmlFor="course-title"
                                            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                                        >
                                            Course Title
                                        </label>
                                        <input
                                            id="course-title"
                                            type="text"
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            required
                                            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-600 outline-none transition-colors"
                                        />
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="course-description"
                                            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                                        >
                                            Description
                                        </label>
                                        <textarea
                                            id="course-description"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            required
                                            rows={4}
                                            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-600 outline-none resize-none transition-colors"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isCreating}
                                        className={`w-full py-2 rounded-lg text-white font-bold transition-all shadow-sm ${
                                            isCreating
                                                ? 'bg-purple-400 cursor-wait'
                                                : 'bg-purple-600 hover:bg-purple-700'
                                        }`}
                                    >
                                        {isCreating ? 'Creating...' : 'Create Course'}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </aside>
                )}

                <section
                    className={`space-y-6 ${isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'}`}
                >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                            All Available Courses
                        </h2>

                        <div className="relative w-full sm:w-72">
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search courses..."
                                aria-label="Search courses"
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm"
                            />
                            <svg
                                className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                aria-hidden="true"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className={availableCoursesGridClass}>
                            {AVAILABLE_SKELETONS.map((n) => (
                                <CourseCardSkeleton key={n} />
                            ))}
                        </div>
                    ) : unEnrolledCourses.length === 0 ? (
                        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-10 rounded-xl shadow-sm text-center transition-colors duration-200">
                            <p className="text-gray-500 dark:text-gray-400">
                                {searchTerm.trim()
                                    ? 'No courses found matching your search.'
                                    : isAdmin
                                      ? 'No courses have been created yet. Use the form on the left to add one.'
                                      : 'You are enrolled in all available courses.'}
                            </p>
                        </div>
                    ) : (
                        <div className={availableCoursesGridClass}>
                            {unEnrolledCourses.map((course) => (
                                <CourseCard
                                    key={course.id}
                                    course={course}
                                    isEnrolled={false}
                                    onEnroll={enroll}
                                    userRole={user?.role}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};