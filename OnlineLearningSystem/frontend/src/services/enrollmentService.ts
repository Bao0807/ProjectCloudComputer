import { API_ENDPOINTS, APP_CONFIG } from '@common/constants';
import type { EnrollmentResponse } from '@common/types';
import { apiClient } from '@lib/apiClient';
import { mockCourses, mockDelay, mockEnrollments, mockLessonProgress, nowIso } from '@mocks/index';

export const enrollmentService = {
  async listMine(): Promise<EnrollmentResponse[]> {
    if (APP_CONFIG.USE_MOCK) {
      return mockDelay(mockEnrollments.map((e) => ({ ...e })));
    }
    const res = await apiClient.request<EnrollmentResponse[]>(API_ENDPOINTS.ENROLLMENTS.MY);
    return res.data || [];
  },

  async enroll(courseId: number | string): Promise<EnrollmentResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const id = Number(courseId);
      const course = mockCourses.find((c) => c.id === id);
      if (!course) throw new Error('Mock: Không tìm thấy khóa học.');
      const validIds = new Set(course.lessons.map((l) => l.id));
      const done = mockLessonProgress.filter((p) => p.courseId === id && validIds.has(p.lessonId) && p.completed).length;
      const rate = course.lessons.length > 0 ? Math.round((done / course.lessons.length) * 10000) / 100 : 0;
      const status = course.lessons.length > 0 && done >= course.lessons.length ? 'COMPLETED' : 'ACTIVE';

      const existing = mockEnrollments.find((e) => e.courseId === id);
      if (existing) {
        Object.assign(existing, { status, totalLessons: course.lessons.length, completedLessons: done, completionRate: rate });
        return mockDelay({ ...existing });
      }
      const created: EnrollmentResponse = {
        id: mockEnrollments.length + 1,
        courseId: id,
        courseTitle: course.title,
        instructorName: course.instructorName,
        status,
        totalLessons: course.lessons.length,
        completedLessons: done,
        completionRate: rate,
        enrolledAt: nowIso(),
        completedAt: status === 'COMPLETED' ? nowIso() : null
      };
      mockEnrollments.push(created);
      return mockDelay({ ...created });
    }
    const res = await apiClient.request<EnrollmentResponse>(API_ENDPOINTS.COURSES.ENROLL(courseId), {
      method: 'POST'
    });
    return res.data;
  },

  async cancel(courseId: number | string): Promise<void> {
    if (APP_CONFIG.USE_MOCK) {
      const existing = mockEnrollments.find((e) => e.courseId === Number(courseId));
      if (existing) existing.status = 'CANCELLED';
      await mockDelay(undefined);
      return;
    }
    await apiClient.request<void>(API_ENDPOINTS.ENROLLMENTS.CANCEL(courseId), { method: 'PATCH' });
  }
};
