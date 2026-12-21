import type { EnrollmentStatus } from './enrollment';

export interface HeartbeatRequest {
  watchedSeconds: number;
  durationSeconds: number;
}

export interface LessonProgressResponse {
  pk: string;
  sk: string;
  userId: number;
  courseId: number;
  lessonId: number;
  lessonTitle: string | null;
  watchedSeconds: number;
  durationSeconds: number;
  progressPercent: number;
  completed: boolean;
  resumeSecond: number;
  updatedAt: string;
}

export interface CourseProgressResponse {
  courseId: number;
  courseTitle: string;
  enrollmentStatus: EnrollmentStatus;
  totalLessons: number;
  completedLessons: number;
  completionRate: number;
  lessons: LessonProgressResponse[];
}
