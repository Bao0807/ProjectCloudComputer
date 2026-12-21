import type { LessonProgressResponse } from '@common/types';

export const mockLessonProgress: LessonProgressResponse[] = [
  {
    pk: 'USER#2',
    sk: 'COURSE#1#LESSON#1',
    userId: 2,
    courseId: 1,
    lessonId: 1,
    lessonTitle: 'Thiết kế VPC, Public/Private Subnet & Gateway Endpoints',
    watchedSeconds: 240,
    durationSeconds: 240,
    progressPercent: 100,
    completed: true,
    resumeSecond: 240,
    updatedAt: '2026-12-16T09:00:00Z'
  },
  {
    pk: 'USER#2',
    sk: 'COURSE#1#LESSON#2',
    userId: 2,
    courseId: 1,
    lessonId: 2,
    lessonTitle: 'Direct-to-S3 Presigned URL & HTTP 206 Range Streaming',
    watchedSeconds: 64,
    durationSeconds: 180,
    progressPercent: 35.56,
    completed: false,
    resumeSecond: 64,
    updatedAt: '2026-12-19T09:00:00Z'
  }
];
