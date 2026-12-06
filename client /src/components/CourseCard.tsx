import React from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Layout,
  Server,
  Network,
  Container,
  Cpu,
  Heart,
  CheckCircle2,
  BookOpen,
  Clock,
  Users,
  ArrowRight,
  Play,
  Loader2,
  Eye,
  Settings2,
} from 'lucide-react';
import { useCourseActions } from '../hooks/useCourseActions';
import type { Course, CourseCategory, UserRole } from '../types';

interface CourseCardProps {
  course: Course;
  isEnrolled?: boolean;
  isEnrolling?: boolean;
  onEnroll?: (courseId: number) => void;
  onUnenroll?: (courseId: number) => void;
  userRole?: UserRole | string;
}

interface CategoryVisual {
  bannerBg: string;
  iconBox: string;
  iconColor: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const CATEGORY_VISUALS: Record<CourseCategory, CategoryVisual> = {
  Frontend: {
    bannerBg: 'bg-indigo-50/70 dark:bg-indigo-950/30',
    iconBox:
      'border-indigo-200/80 bg-white/85 dark:border-indigo-800/60 dark:bg-zinc-900/85',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    Icon: Layout,
  },
  Backend: {
    bannerBg: 'bg-emerald-50/70 dark:bg-emerald-950/30',
    iconBox:
      'border-emerald-200/80 bg-white/85 dark:border-emerald-800/60 dark:bg-zinc-900/85',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    Icon: Server,
  },
  'System Design': {
    bannerBg: 'bg-violet-50/70 dark:bg-violet-950/30',
    iconBox:
      'border-violet-200/80 bg-white/85 dark:border-violet-800/60 dark:bg-zinc-900/85',
    iconColor: 'text-violet-600 dark:text-violet-400',
    Icon: Network,
  },
  DevOps: {
    bannerBg: 'bg-amber-50/70 dark:bg-amber-950/25',
    iconBox:
      'border-amber-200/80 bg-white/85 dark:border-amber-800/60 dark:bg-zinc-900/85',
    iconColor: 'text-amber-600 dark:text-amber-400',
    Icon: Container,
  },
  'CS Core': {
    bannerBg: 'bg-sky-50/70 dark:bg-sky-950/30',
    iconBox:
      'border-sky-200/80 bg-white/85 dark:border-sky-800/60 dark:bg-zinc-900/85',
    iconColor: 'text-sky-600 dark:text-sky-400',
    Icon: Cpu,
  },
};

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  isEnrolled = false,
  isEnrolling = false,
  onEnroll,
  userRole,
}) => {
  const navigate = useNavigate();

  const initialLikes = course.likes_count ?? course.total_likes ?? 0;
  const studentsCount = course.students_count ?? course.enrolled_count ?? 0;
  const lessonsCount = course.lessons_count ?? 0;
  const durationHours = course.duration_hours ?? 10;
  const category: CourseCategory = course.category ?? 'Backend';
  const level = course.level ?? 'Intermediate';
  const techStack = course.tech_stack ?? [];

  const { isLiked, likesCount, isLikeLoading, toggleLike } = useCourseActions(
    course.id,
    Boolean(course.is_liked_by_user),
    initialLikes
  );

  const visual = CATEGORY_VISUALS[category] ?? CATEGORY_VISUALS.Backend;
  const CategoryIcon = visual.Icon;

  const isAdmin = userRole === 'admin';
  const isStudent = userRole === 'student';
  const isGuest = !userRole;

  const visibleStack = techStack.slice(0, 3);
  const extraStackCount = Math.max(0, techStack.length - 3);

  const handleOpenCourse = () => {
    if (isGuest) {
      toast('Sign in to view course details');
      navigate('/login');
      return;
    }
    navigate(`/courses/${course.id}`);
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGuest) {
      toast('Sign in to like courses');
      navigate('/login');
      return;
    }
    void toggleLike(userRole);
  };

  const handleEnrollClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGuest) {
      toast('Sign in to enroll in courses');
      navigate('/login');
      return;
    }
    if (onEnroll && !isEnrolling) {
      onEnroll(course.id);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-all duration-200 hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
      <div
        onClick={handleOpenCourse}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenCourse();
          }
        }}
        className={`relative flex h-28 cursor-pointer items-center border-b border-zinc-100 px-5 dark:border-zinc-800/80 ${visual.bannerBg}`}
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(113,113,122,0.16) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      >
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border shadow-xs backdrop-blur-xs ${visual.iconBox}`}
        >
          <CategoryIcon
            className={`h-6 w-6 ${visual.iconColor}`}
            strokeWidth={1.75}
          />
        </div>

        {isStudent && isEnrolled && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 backdrop-blur-sm dark:border-emerald-800/60 dark:bg-zinc-900/90 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
            <span>Enrolled</span>
          </span>
        )}

        <button
          type="button"
          onClick={handleLikeClick}
          disabled={isLikeLoading}
          aria-label={isLiked ? 'Unlike course' : 'Like course'}
          className={[
            'absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums backdrop-blur-sm transition-colors',
            isLiked
              ? 'border-rose-200 bg-white/95 text-rose-600 dark:border-rose-900/70 dark:bg-zinc-900/95 dark:text-rose-400'
              : 'border-zinc-200/80 bg-white/85 text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-700/80 dark:bg-zinc-900/85 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-50',
          ].join(' ')}
        >
          <Heart
            className={`h-3.5 w-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`}
            strokeWidth={1.75}
          />
          <span>{likesCount}</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {category}
          </span>
          <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            {level}
          </span>
        </div>

        <h3
          onClick={handleOpenCourse}
          className="mt-3 line-clamp-1 cursor-pointer text-lg font-semibold tracking-tight text-zinc-950 transition-colors group-hover:text-indigo-600 dark:text-zinc-50 dark:group-hover:text-indigo-400"
          title={course.title}
        >
          {course.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {course.description}
        </p>

        {visibleStack.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {visibleStack.map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-zinc-200 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
              >
                {tech}
              </span>
            ))}
            {extraStackCount > 0 && (
              <span className="rounded-md border border-zinc-200 px-2 py-0.5 text-[11px] font-medium text-zinc-500 tabular-nums dark:border-zinc-800 dark:text-zinc-400">
                +{extraStackCount}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center gap-4 border-t border-zinc-100 pt-4 text-xs text-zinc-500 tabular-nums dark:border-zinc-800/80 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{lessonsCount} lessons</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{durationHours}h</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{studentsCount}</span>
          </span>
        </div>

        <div className="mt-4">
          {isAdmin ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(`/courses/${course.id}`)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <Eye className="h-4 w-4" strokeWidth={1.75} />
                <span>Preview Course</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                title="Manage in Studio"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
              >
                <Settings2 className="h-4 w-4" strokeWidth={1.75} />
                <span className="hidden sm:inline">Studio</span>
              </button>
            </div>
          ) : isStudent && isEnrolled ? (
            <button
              type="button"
              onClick={() => navigate(`/courses/${course.id}`)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Play className="h-4 w-4" strokeWidth={1.75} />
              <span>Continue Learning</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEnrollClick}
              disabled={isEnrolling}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:border-zinc-300 hover:bg-zinc-50 disabled:cursor-wait disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {isEnrolling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  <span>Enrolling...</span>
                </>
              ) : (
                <>
                  <span>Enroll Now</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};