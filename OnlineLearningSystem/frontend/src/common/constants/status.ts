export const USER_ROLE = {
  STUDENT: 'STUDENT',
  INSTRUCTOR: 'INSTRUCTOR'
} as const;

export const COURSE_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED'
} as const;

export const ENROLLMENT_STATUS = {
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED'
} as const;

export const VIDEO_UPLOAD_STATUS = {
  PENDING: 'PENDING',
  READY: 'READY',
  FAILED: 'FAILED'
} as const;

export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm'] as const;
export const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024;
export const HEARTBEAT_INTERVAL_MS = 10_000;
