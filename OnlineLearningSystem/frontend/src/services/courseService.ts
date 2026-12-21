import { API_ENDPOINTS, APP_CONFIG } from '@common/constants';
import type {
  CourseDetailResponse,
  CourseStatus,
  CourseSummaryResponse,
  CreateCourseRequest,
  CreateLessonRequest,
  LessonResponse,
  ReorderLessonsRequest,
  UpdateCourseRequest,
  UpdateLessonRequest
} from '@common/types';
import { apiClient } from '@lib/apiClient';
import { getMockUserId, mockAccounts, mockCourses, mockDelay, nowIso, syncMockEnrollment, toCourseSummary } from '@mocks/index';

function findMockCourse(courseId: number | string): CourseDetailResponse {
  const course = mockCourses.find((c) => c.id === Number(courseId));
  if (!course) throw new Error('Mock: Không tìm thấy khóa học.');
  return course;
}

function recalcCourse(course: CourseDetailResponse): void {
  course.totalLessons = course.lessons.length;
  course.totalDurationSec = course.lessons.reduce((sum, l) => sum + (l.video?.durationSec || 0), 0);
  course.totalStorageBytes = course.lessons.reduce((sum, l) => sum + (l.video?.fileSizeBytes || 0), 0);
  course.updatedAt = nowIso();
}

export const courseService = {
  async listPublic(skipAuth = false): Promise<CourseSummaryResponse[]> {
    if (APP_CONFIG.USE_MOCK) {
      return mockDelay(mockCourses.filter((c) => c.status === 'PUBLISHED').map(toCourseSummary));
    }
    const res = await apiClient.request<CourseSummaryResponse[]>(API_ENDPOINTS.COURSES.ROOT, { skipAuth });
    return res.data || [];
  },

  async listMine(): Promise<CourseSummaryResponse[]> {
    if (APP_CONFIG.USE_MOCK) {
      return mockDelay(mockCourses.map(toCourseSummary));
    }
    const res = await apiClient.request<CourseSummaryResponse[]>(API_ENDPOINTS.COURSES.MINE);
    return res.data || [];
  },

  async getById(courseId: number | string, skipAuth = false): Promise<CourseDetailResponse> {
    if (APP_CONFIG.USE_MOCK) {
      return mockDelay(structuredClone(findMockCourse(courseId)));
    }
    const res = await apiClient.request<CourseDetailResponse>(API_ENDPOINTS.COURSES.BY_ID(courseId), { skipAuth });
    return res.data;
  },

  async create(payload: CreateCourseRequest): Promise<CourseDetailResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const user = mockAccounts.find((a) => a.user.id === getMockUserId())?.user;
      const nextId = Math.max(0, ...mockCourses.map((c) => c.id)) + 1;
      const created: CourseDetailResponse = {
        id: nextId,
        title: payload.title,
        description: payload.description,
        status: 'DRAFT',
        instructorId: user?.id || 1,
        instructorName: user?.fullName || 'Giảng viên Demo',
        totalLessons: 0,
        totalDurationSec: 0,
        totalStorageBytes: 0,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        lessons: []
      };
      mockCourses.push(created);
      return mockDelay(structuredClone(created));
    }
    const res = await apiClient.request<CourseDetailResponse>(API_ENDPOINTS.COURSES.ROOT, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async update(courseId: number | string, payload: UpdateCourseRequest): Promise<CourseDetailResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const course = findMockCourse(courseId);
      course.title = payload.title;
      course.description = payload.description;
      recalcCourse(course);
      return mockDelay(structuredClone(course));
    }
    const res = await apiClient.request<CourseDetailResponse>(API_ENDPOINTS.COURSES.BY_ID(courseId), {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async updateStatus(courseId: number | string, status: CourseStatus): Promise<CourseDetailResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const course = findMockCourse(courseId);
      if (status === 'PUBLISHED') {
        if (course.lessons.length === 0) {
          throw new Error('Mock: Chưa thể xuất bản — khóa học cần ít nhất 1 bài học có video READY.');
        }
        const missingCount = course.lessons.filter((l) => !l.hasPlayableVideo).length;
        if (missingCount > 0) {
          throw new Error(`Mock: Chưa thể xuất bản — còn ${missingCount} bài học chưa có video READY.`);
        }
      }
      course.status = status;
      course.updatedAt = nowIso();
      return mockDelay(structuredClone(course));
    }
    const res = await apiClient.request<CourseDetailResponse>(API_ENDPOINTS.COURSES.STATUS(courseId), {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return res.data;
  },

  async remove(courseId: number | string): Promise<void> {
    if (APP_CONFIG.USE_MOCK) {
      const idx = mockCourses.findIndex((c) => c.id === Number(courseId));
      if (idx >= 0) mockCourses.splice(idx, 1);
      await mockDelay(undefined);
      return;
    }
    await apiClient.request<void>(API_ENDPOINTS.COURSES.BY_ID(courseId), { method: 'DELETE' });
  },

  async addLesson(courseId: number | string, payload: CreateLessonRequest): Promise<LessonResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const course = findMockCourse(courseId);
      const allLessonIds = mockCourses.flatMap((c) => c.lessons.map((l) => l.id));
      const lesson: LessonResponse = {
        id: Math.max(0, ...allLessonIds) + 1,
        courseId: course.id,
        title: payload.title,
        orderIndex: course.lessons.length + 1,
        hasPlayableVideo: false,
        video: null,
        createdAt: nowIso()
      };
      course.lessons.push(lesson);
      recalcCourse(course);
      syncMockEnrollment(course.id);
      return mockDelay(structuredClone(lesson));
    }
    const res = await apiClient.request<LessonResponse>(API_ENDPOINTS.COURSES.LESSONS(courseId), {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async updateLesson(lessonId: number | string, payload: UpdateLessonRequest): Promise<LessonResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const lesson = mockCourses.flatMap((c) => c.lessons).find((l) => l.id === Number(lessonId));
      if (!lesson) throw new Error('Mock: Không tìm thấy bài học.');
      lesson.title = payload.title;
      return mockDelay(structuredClone(lesson));
    }
    const res = await apiClient.request<LessonResponse>(API_ENDPOINTS.LESSONS.BY_ID(lessonId), {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async reorderLessons(courseId: number | string, payload: ReorderLessonsRequest): Promise<void> {
    if (APP_CONFIG.USE_MOCK) {
      const course = findMockCourse(courseId);
      const byId = new Map(course.lessons.map((l) => [l.id, l]));
      course.lessons = payload.lessonIds
        .map((id, i) => {
          const item = byId.get(id);
          return item ? { ...item, orderIndex: i + 1 } : null;
        })
        .filter(Boolean) as LessonResponse[];
      await mockDelay(undefined);
      return;
    }
    await apiClient.request<void>(API_ENDPOINTS.COURSES.REORDER_LESSONS(courseId), {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async deleteLesson(lessonId: number | string): Promise<void> {
    if (APP_CONFIG.USE_MOCK) {
      for (const course of mockCourses) {
        const idx = course.lessons.findIndex((l) => l.id === Number(lessonId));
        if (idx >= 0) {
          course.lessons.splice(idx, 1);
          course.lessons.forEach((l, i) => (l.orderIndex = i + 1));
          recalcCourse(course);
          syncMockEnrollment(course.id);
          break;
        }
      }
      await mockDelay(undefined);
      return;
    }
    await apiClient.request<void>(API_ENDPOINTS.LESSONS.BY_ID(lessonId), { method: 'DELETE' });
  }
};
