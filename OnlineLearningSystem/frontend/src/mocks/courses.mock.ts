import type { CourseDetailResponse, CourseSummaryResponse } from '@common/types';

export const mockCourses: CourseDetailResponse[] = [
  {
    id: 1,
    title: 'AWS Cloud Computing Fundamentals',
    description: 'Làm chủ VPC, EC2, Elastic Beanstalk, RDS PostgreSQL, Amazon S3 và DynamoDB qua dự án Mini LMS.',
    status: 'PUBLISHED',
    instructorId: 1,
    instructorName: 'Giảng viên Demo',
    totalLessons: 2,
    totalDurationSec: 420,
    totalStorageBytes: 18_874_368,
    createdAt: '2026-12-05T08:00:00Z',
    updatedAt: '2026-12-16T08:00:00Z',
    lessons: [
      {
        id: 1,
        courseId: 1,
        title: 'Thiết kế VPC, Public/Private Subnet & Gateway Endpoints',
        orderIndex: 1,
        hasPlayableVideo: true,
        createdAt: '2026-12-05T09:00:00Z',
        video: {
          id: 1,
          s3Key: 'videos/course-1/lesson-1/mock-vpc.mp4',
          fileSizeBytes: 10_485_760,
          fileSizeMB: 10,
          durationSec: 240,
          contentType: 'video/mp4',
          storageClass: 'STANDARD',
          uploadStatus: 'READY',
          uploadedAt: '2026-12-05T09:30:00Z'
        }
      },
      {
        id: 2,
        courseId: 1,
        title: 'Direct-to-S3 Presigned URL & HTTP 206 Range Streaming',
        orderIndex: 2,
        hasPlayableVideo: true,
        createdAt: '2026-12-06T09:00:00Z',
        video: {
          id: 2,
          s3Key: 'videos/course-1/lesson-2/mock-s3.mp4',
          fileSizeBytes: 8_388_608,
          fileSizeMB: 8,
          durationSec: 180,
          contentType: 'video/mp4',
          storageClass: 'STANDARD',
          uploadStatus: 'READY',
          uploadedAt: '2026-12-06T09:30:00Z'
        }
      }
    ]
  },
  {
    id: 2,
    title: 'Spring Boot 3 REST API & Flyway Migration',
    description: 'Xây dựng API chuẩn RESTful với JWT, phân quyền RBAC, Flyway PostgreSQL và kiểm thử E2E.',
    status: 'PUBLISHED',
    instructorId: 1,
    instructorName: 'Giảng viên Demo',
    totalLessons: 1,
    totalDurationSec: 300,
    totalStorageBytes: 12_582_912,
    createdAt: '2026-12-08T08:00:00Z',
    updatedAt: '2026-12-18T08:00:00Z',
    lessons: [
      {
        id: 3,
        courseId: 2,
        title: 'Kiến trúc Controller — Service — Repository & Security',
        orderIndex: 1,
        hasPlayableVideo: true,
        createdAt: '2026-12-08T09:00:00Z',
        video: {
          id: 3,
          s3Key: 'videos/course-2/lesson-3/mock-spring.mp4',
          fileSizeBytes: 12_582_912,
          fileSizeMB: 12,
          durationSec: 300,
          contentType: 'video/mp4',
          storageClass: 'STANDARD',
          uploadStatus: 'READY',
          uploadedAt: '2026-12-08T09:30:00Z'
        }
      }
    ]
  },
  {
    id: 3,
    title: 'React Feature-Based Architecture (Bản nháp)',
    description: 'Tổ chức mã nguồn frontend React + TypeScript + Zustand rõ ràng, dễ mở rộng và bàn giao.',
    status: 'DRAFT',
    instructorId: 1,
    instructorName: 'Giảng viên Demo',
    totalLessons: 0,
    totalDurationSec: 0,
    totalStorageBytes: 0,
    createdAt: '2026-12-20T08:00:00Z',
    updatedAt: '2026-12-20T08:00:00Z',
    lessons: []
  }
];

export function toCourseSummary(course: CourseDetailResponse): CourseSummaryResponse {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    status: course.status,
    instructorId: course.instructorId,
    instructorName: course.instructorName,
    lessonCount: course.lessons.length,
    readyVideoCount: course.lessons.filter((l) => l.hasPlayableVideo).length,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt
  };
}
