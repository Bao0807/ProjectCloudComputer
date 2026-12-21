export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  MY_LEARNING: '/my-learning',
  INSTRUCTOR: '/instructor',
  PROFILE: '/profile',
  courseDetail: (courseId: number | string) => `/courses/${courseId}`,
  learnCourse: (courseId: number | string, lessonId?: number | string) =>
    lessonId ? `/learn/${courseId}?lesson=${lessonId}` : `/learn/${courseId}`,
  instructorCourse: (courseId: number | string) => `/instructor/courses/${courseId}`
} as const;
