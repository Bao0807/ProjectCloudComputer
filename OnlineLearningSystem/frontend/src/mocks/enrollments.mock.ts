import type { EnrollmentResponse } from '@common/types';
import { mockCourses } from './courses.mock';
import { mockLessonProgress } from './progress.mock';
import { nowIso } from './mockUtils';

export const mockEnrollments: EnrollmentResponse[] = [
  {
    id: 1,
    courseId: 1,
    courseTitle: 'AWS Cloud Computing Fundamentals',
    instructorName: 'Giảng viên Demo',
    status: 'ACTIVE',
    totalLessons: 2,
    completedLessons: 1,
    completionRate: 50,
    enrolledAt: '2026-12-10T08:00:00Z',
    completedAt: null
  }
];

export function syncMockEnrollment(courseId: number): void {
  const course = mockCourses.find((c) => c.id === courseId);
  const enr = mockEnrollments.find((e) => e.courseId === courseId);
  if (!course || !enr || enr.status === 'CANCELLED') return;

  const validLessonIds = new Set(course.lessons.map((l) => l.id));
  const completedLessons = mockLessonProgress.filter(
    (p) => p.courseId === courseId && validLessonIds.has(p.lessonId) && p.completed
  ).length;
  const totalLessons = course.lessons.length;
  const completionRate = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 10000) / 100 : 0;

  enr.totalLessons = totalLessons;
  enr.completedLessons = completedLessons;
  enr.completionRate = completionRate;
  if (totalLessons > 0 && completedLessons >= totalLessons) {
    enr.status = 'COMPLETED';
    enr.completedAt = enr.completedAt || nowIso();
  } else {
    enr.status = 'ACTIVE';
    enr.completedAt = null;
  }
}
