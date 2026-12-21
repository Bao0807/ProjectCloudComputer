import { API_ENDPOINTS, APP_CONFIG } from '@common/constants';
import type { CourseProgressResponse, HeartbeatRequest, LessonProgressResponse } from '@common/types';
import { apiClient } from '@lib/apiClient';
import { mockCourses, mockDelay, mockEnrollments, mockLessonProgress, nowIso, syncMockEnrollment } from '@mocks/index';

export const progressService = {
  async listMine(): Promise<LessonProgressResponse[]> {
    if (APP_CONFIG.USE_MOCK) {
      return mockDelay(mockLessonProgress.map((p) => ({ ...p })));
    }
    const res = await apiClient.request<LessonProgressResponse[]>(API_ENDPOINTS.PROGRESS.ME);
    return res.data || [];
  },

  async getByCourse(courseId: number | string): Promise<CourseProgressResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const id = Number(courseId);
      const course = mockCourses.find((c) => c.id === id);
      const enr = mockEnrollments.find((e) => e.courseId === id);
      if (!course || !enr || enr.status === 'CANCELLED') {
        throw new Error('Mock: Bạn chưa đăng ký khóa học này.');
      }
      const validIds = new Set(course.lessons.map((l) => l.id));
      const lessons = mockLessonProgress.filter((p) => p.courseId === id && validIds.has(p.lessonId));
      const completedLessons = lessons.filter((l) => l.completed).length;
      const completionRate = course.lessons.length > 0 ? Math.round((completedLessons / course.lessons.length) * 10000) / 100 : 0;
      return mockDelay({
        courseId: id,
        courseTitle: course.title,
        enrollmentStatus: enr.status,
        totalLessons: course.lessons.length,
        completedLessons,
        completionRate,
        lessons: lessons.map((p) => ({ ...p }))
      });
    }
    const res = await apiClient.request<CourseProgressResponse>(API_ENDPOINTS.COURSES.PROGRESS(courseId));
    return res.data;
  },

  async sendHeartbeat(lessonId: number | string, payload: HeartbeatRequest): Promise<LessonProgressResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const id = Number(lessonId);
      const course = mockCourses.find((c) => c.lessons.some((l) => l.id === id));
      const lesson = course?.lessons.find((l) => l.id === id);
      if (!course || !lesson) throw new Error('Mock: Không tìm thấy bài học.');
      if (!lesson.hasPlayableVideo || !lesson.video || lesson.video.uploadStatus !== 'READY') {
        throw new Error('Mock: Bài học chưa có video ở trạng thái READY.');
      }
      const effectiveDuration = lesson.video.durationSec;
      if (effectiveDuration <= 0) {
        throw new Error('Mock: Video bài học chưa có thời lượng hợp lệ.');
      }
      const watched = Math.min(Math.max(0, payload.watchedSeconds), effectiveDuration);
      const currentPct = Math.round((watched / Math.max(1, effectiveDuration)) * 10000) / 100;
      const existing = mockLessonProgress.find((p) => p.lessonId === id);
      const bestPct = Math.max(existing?.progressPercent || 0, currentPct);
      const completed = Boolean(existing?.completed || bestPct >= 90);
      const updated: LessonProgressResponse = {
        pk: 'USER#2',
        sk: `COURSE#${course.id}#LESSON#${id}`,
        userId: 2,
        courseId: course.id,
        lessonId: id,
        lessonTitle: lesson.title,
        watchedSeconds: watched,
        durationSeconds: effectiveDuration,
        progressPercent: bestPct,
        completed,
        resumeSecond: watched,
        updatedAt: nowIso()
      };
      if (existing) Object.assign(existing, updated);
      else mockLessonProgress.push(updated);
      syncMockEnrollment(course.id);
      return mockDelay({ ...updated }, 100);
    }
    const res = await apiClient.request<LessonProgressResponse>(API_ENDPOINTS.PROGRESS.HEARTBEAT(lessonId), {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.data;
  }
};
