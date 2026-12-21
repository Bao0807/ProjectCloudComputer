export const API_ENDPOINTS = {
  HEALTH: '/actuator/health',
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    REGISTER: '/api/v1/auth/register',
    ME: '/api/v1/auth/me',
    PASSWORD: '/api/v1/auth/password'
  },
  COURSES: {
    ROOT: '/api/v1/courses',
    MINE: '/api/v1/courses?mine=true',
    BY_ID: (courseId: number | string) => `/api/v1/courses/${courseId}`,
    STATUS: (courseId: number | string) => `/api/v1/courses/${courseId}/status`,
    ENROLL: (courseId: number | string) => `/api/v1/courses/${courseId}/enroll`,
    LESSONS: (courseId: number | string) => `/api/v1/courses/${courseId}/lessons`,
    REORDER_LESSONS: (courseId: number | string) => `/api/v1/courses/${courseId}/lessons/reorder`,
    PROGRESS: (courseId: number | string) => `/api/v1/courses/${courseId}/progress`
  },
  LESSONS: {
    BY_ID: (lessonId: number | string) => `/api/v1/lessons/${lessonId}`,
    VIDEO: (lessonId: number | string) => `/api/v1/lessons/${lessonId}/video`,
    UPLOAD_URL: (lessonId: number | string) => `/api/v1/lessons/${lessonId}/video/upload-url`,
    CONFIRM_UPLOAD: (lessonId: number | string) => `/api/v1/lessons/${lessonId}/video/confirm`,
    PLAY_URL: (lessonId: number | string) => `/api/v1/lessons/${lessonId}/video/play-url`
  },
  ENROLLMENTS: {
    MY: '/api/v1/enrollments/my',
    CANCEL: (courseId: number | string) => `/api/v1/enrollments/${courseId}/cancel`
  },
  PROGRESS: {
    ME: '/api/v1/progress/me',
    HEARTBEAT: (lessonId: number | string) => `/api/v1/progress/lessons/${lessonId}`
  },
  VIDEOS: {
    QUOTA: '/api/v1/videos/quota'
  }
} as const;
