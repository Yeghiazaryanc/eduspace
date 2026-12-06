import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Layers,
  CheckCircle2,
  ShieldCheck,
  Database,
  Layout,
  Server,
  Container,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { CourseCard } from '../components/CourseCard';
import { CourseCardSkeleton } from '../components/CourseCardSkeleton';
import type { Course, CourseCategory } from '../types';

interface TrackCardItem {
  title: string;
  description: string;
  category: CourseCategory;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const LEARNING_TRACKS: TrackCardItem[] = [
  {
    title: 'Frontend & TypeScript',
    description:
      'Component patterns, atomic client state, rendering boundaries, and production Next.js workflows.',
    category: 'Frontend',
    icon: Layout,
  },
  {
    title: 'Backend & Databases',
    description:
      'Node.js & Express APIs, NestJS architecture, relational schema design, and PostgreSQL query tuning.',
    category: 'Backend',
    icon: Server,
  },
  {
    title: 'DevOps & System Design',
    description:
      'Multi-stage Docker builds, Nginx reverse proxies, CI/CD pipelines, and scalable system architecture.',
    category: 'DevOps',
    icon: Container,
  },
];

const pickFeaturedThree = (allCourses: Course[]): Course[] => {
  if (allCourses.length <= 3) return allCourses;

  const targetCategories: CourseCategory[] = ['Frontend', 'Backend', 'DevOps'];
  const picked: Course[] = [];
  const usedIds = new Set<number>();

  for (const cat of targetCategories) {
    const match = allCourses.find(
      (c) => c.category === cat && !usedIds.has(c.id)
    );
    if (match) {
      picked.push(match);
      usedIds.add(match.id);
    }
  }

  for (const c of allCourses) {
    if (picked.length === 3) break;
    if (!usedIds.has(c.id)) {
      picked.push(c);
      usedIds.add(c.id);
    }
  }

  return picked;
};

export const Home: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [featuredCourses, setFeaturedCourses] = useState<Course[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<Set<number>>(() => new Set());
  const [isLoadingCourses, setIsLoadingCourses] = useState<boolean>(true);

  useEffect(() => {
    const controller = new AbortController();

    const loadLandingData = async () => {
      setIsLoadingCourses(true);
      try {
        const coursesRes = await api.get<Course[]>('/api/courses', {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setFeaturedCourses(pickFeaturedThree(coursesRes.data));
        }

        if (isAuthenticated && user?.role === 'student') {
          const myRes = await api.get<Array<{ id: number }>>(
            '/api/enrollments/my-courses',
            { signal: controller.signal }
          );
          if (!controller.signal.aborted) {
            setEnrolledIds(new Set(myRes.data.map((c) => c.id)));
          }
        }
      } catch {
        // Silent fallback՝ landing էջը մնում է հասանելի նույնիսկ եթե կատալոգը ժամանակավոր չբեռնվի
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingCourses(false);
        }
      }
    };

    void loadLandingData();

    return () => controller.abort();
  }, [isAuthenticated, user?.role]);

  return (
    <div className="bg-zinc-50 text-zinc-950 transition-colors dark:bg-zinc-950 dark:text-zinc-50">
      {/* Hero Section */}
      <section className="border-b border-zinc-200/80 pt-12 pb-14 sm:pt-16 sm:pb-20 dark:border-zinc-800/80">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              <Layers
                className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400"
                strokeWidth={1.75}
              />
              <span>Full-Stack Engineering LMS</span>
            </div>

            <h1 className="mt-5 text-3xl font-semibold leading-[1.1] tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
              Structured engineering courses built for real-world systems.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-500 sm:text-lg dark:text-zinc-400">
              Explore hands-on tracks across Frontend, Backend, System Design, and DevOps with automatic lesson progress tracking.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/courses"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <span>Explore Courses</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>

              <Link
                to="/login"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
              >
                Try Demo
              </Link>
            </div>
          </div>

          {/* Right Preview Card: Real Architecture Highlights */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5 dark:border-zinc-800">
                <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                  Platform Architecture
                </span>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  v2
                </span>
              </div>

              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-indigo-400">
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      90% Auto-Completion
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      Idempotent lesson completion tracked automatically as students watch lessons.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-indigo-400">
                    <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      Role-Based Studio (RBAC)
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      Dedicated Student learning views and Admin course/curriculum management.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-indigo-400">
                    <Database className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      SQL &amp; API Filtering
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      Indexed PostgreSQL queries supporting category, difficulty level, and search.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Tracks Section */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
              Engineering Tracks
            </h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Focused paths organized by domain and technical depth.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {LEARNING_TRACKS.map(({ title, description, category, icon: Icon }) => (
              <Link
                key={category}
                to={`/courses?category=${encodeURIComponent(category)}`}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 transition-all hover:border-zinc-300 hover:shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-indigo-400">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-zinc-950 transition-colors group-hover:text-indigo-600 dark:text-zinc-50 dark:group-hover:text-indigo-400">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {description}
                  </p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-200">
                  <span>Browse {category}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Courses Section */}
      <section className="border-t border-zinc-200/80 py-14 sm:py-16 dark:border-zinc-800/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
                Featured Courses
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Sample courses across key engineering disciplines.
              </p>
            </div>

            <Link
              to="/courses"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <span>View all courses</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          {isLoadingCourses ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <CourseCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  isEnrolled={enrolledIds.has(course.id)}
                  userRole={user?.role}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-200 py-8 dark:border-zinc-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white dark:bg-indigo-500">
              E
            </span>
            <span className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              EduSpace
            </span>
            <span className="text-xs text-zinc-400 dark:text-zinc-500">
              Engineering Learning Platform
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <Link
              to="/courses"
              className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              Courses
            </Link>
            <Link
              to="/login"
              className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;