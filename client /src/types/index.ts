export type UserRole = 'student' | 'admin';

export type CourseCategory =
  | 'Frontend'
  | 'Backend'
  | 'System Design'
  | 'DevOps'
  | 'CS Core';

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type LessonTabType = 'notes' | 'discussion';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  avatar_url?: string;
  theme?: 'light' | 'dark';
  created_at?: string;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  category?: CourseCategory;
  level?: CourseLevel;
  tech_stack?: string[];
  duration_hours?: number;
  created_at: string;
  students_count?: number;
  likes_count?: number;
  comments_count?: number;
  lessons_count?: number;
  enrolled_count: number;
  total_likes: number;
  is_liked_by_user: boolean;
}

export interface EnrolledCourse {
  id: number;
  title: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  tech_stack: string[];
  duration_hours: number;
  created_at: string;
  enrolled_at: string;
  last_lesson_id?: number | null;
  last_lesson_title?: string | null;
  last_tab?: LessonTabType | null;
  total_lessons_count: number;
  completed_lessons_count: number;
  progress_percentage: number;
  next_lesson_id: number | null;
  next_lesson_title: string | null;
}

export interface Comment {
  id: number;
  content: string;
  created_at: string;
  author_name: string;
  author_id: number;
  avatar_url?: string;
}

export interface Notification {
  id: number;
  message: string;
  is_read: boolean;
  created_at: string;
  course_id: number | null;
}

export interface CourseDetailsData {
  id: number;
  title: string;
  description: string;
  category?: CourseCategory;
  level?: CourseLevel;
  tech_stack?: string[];
  duration_hours?: number;
  created_at: string;
  is_liked_by_user?: boolean;
  total_likes?: number;
  likes_count?: number;
  comments_count?: number;
}

export interface LessonData {
  id: number;
  course_id: number;
  title: string;
  video_url: string | null;
  content: string | null;
  order_index: number;
  is_completed?: boolean;
  created_at?: string;
}

export interface AdminStats {
  total_courses: number;
  total_students: number;
  total_lessons: number;
  total_enrollments: number;
}