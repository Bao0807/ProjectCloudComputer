import type { StorageClass, VideoUploadStatus } from './video';

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface VideoSummary {
  id: number;
  s3Key: string | null;
  fileSizeBytes: number;
  fileSizeMB: number;
  durationSec: number;
  contentType: string;
  storageClass: StorageClass;
  uploadStatus: VideoUploadStatus;
  uploadedAt: string | null;
}

export interface LessonResponse {
  id: number;
  courseId: number;
  title: string;
  orderIndex: number;
  hasPlayableVideo: boolean;
  video: VideoSummary | null;
  createdAt: string;
}

export interface CourseSummaryResponse {
  id: number;
  title: string;
  description: string | null;
  status: CourseStatus;
  instructorId: number;
  instructorName: string;
  lessonCount: number;
  readyVideoCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseDetailResponse {
  id: number;
  title: string;
  description: string | null;
  status: CourseStatus;
  instructorId: number;
  instructorName: string;
  totalLessons: number;
  totalDurationSec: number;
  totalStorageBytes: number;
  createdAt: string;
  updatedAt: string;
  lessons: LessonResponse[];
}

export interface CreateCourseRequest {
  title: string;
  description: string;
}

export interface UpdateCourseRequest {
  title: string;
  description: string;
}

export interface UpdateCourseStatusRequest {
  status: CourseStatus;
}

export interface CreateLessonRequest {
  title: string;
  orderIndex?: number;
}

export interface UpdateLessonRequest {
  title: string;
  orderIndex?: number;
}

export interface ReorderLessonsRequest {
  lessonIds: number[];
}
