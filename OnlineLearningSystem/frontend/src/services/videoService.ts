import { API_ENDPOINTS, APP_CONFIG } from '@common/constants';
import type {
  ConfirmUploadRequest,
  PlayUrlResponse,
  StorageQuotaResponse,
  UploadUrlRequest,
  UploadUrlResponse,
  VideoMetadataResponse
} from '@common/types';
import { apiClient } from '@lib/apiClient';
import { uploadFileToS3, type S3UploadResult } from '@lib/s3Uploader';
import { buildMockQuota, mockCourses, mockDelay, mockLessonProgress, nowIso } from '@mocks/index';

export const videoService = {
  async getQuota(): Promise<StorageQuotaResponse> {
    if (APP_CONFIG.USE_MOCK) {
      return mockDelay(buildMockQuota());
    }
    const res = await apiClient.request<StorageQuotaResponse>(API_ENDPOINTS.VIDEOS.QUOTA);
    return res.data;
  },

  async createUploadUrl(lessonId: number | string, payload: UploadUrlRequest): Promise<UploadUrlResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const quota = buildMockQuota();
      return mockDelay({
        lessonId: Number(lessonId),
        bucketName: 'mock-video-bucket',
        s3Key: `videos/mock/lesson-${lessonId}.mp4`,
        uploadUrl: 'mock://local-upload',
        httpMethod: 'PUT',
        contentType: payload.contentType,
        expiresInSeconds: 600,
        remainingQuotaBytes: Math.max(0, quota.remainingBytes - payload.fileSizeBytes)
      });
    }
    const res = await apiClient.request<UploadUrlResponse>(API_ENDPOINTS.LESSONS.UPLOAD_URL(lessonId), {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async uploadDirectToS3(
    uploadUrl: string,
    file: File,
    contentType: string,
    onProgress?: (percent: number) => void
  ): Promise<S3UploadResult> {
    if (APP_CONFIG.USE_MOCK) {
      onProgress?.(45);
      await mockDelay(undefined, 250);
      onProgress?.(100);
      return { status: 200, etag: '"mock-etag"' };
    }
    return uploadFileToS3(uploadUrl, file, contentType, onProgress);
  },

  async confirmUpload(lessonId: number | string, payload: ConfirmUploadRequest): Promise<VideoMetadataResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const lesson = mockCourses.flatMap((c) => c.lessons).find((l) => l.id === Number(lessonId));
      if (!lesson) throw new Error('Mock: Không tìm thấy bài học.');
      const meta: VideoMetadataResponse = {
        id: lesson.video?.id || Number(lessonId) + 100,
        lessonId: lesson.id,
        s3Key: `videos/course-${lesson.courseId}/lesson-${lesson.id}/mock.mp4`,
        fileSizeBytes: 5_242_880,
        fileSizeMB: 5,
        durationSec: payload.durationSec || 120,
        contentType: 'video/mp4',
        storageClass: 'STANDARD',
        uploadStatus: 'READY',
        uploadedAt: nowIso()
      };
      lesson.hasPlayableVideo = true;
      lesson.video = { ...meta };
      return mockDelay(meta);
    }
    const res = await apiClient.request<VideoMetadataResponse>(API_ENDPOINTS.LESSONS.CONFIRM_UPLOAD(lessonId), {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async getPlayUrl(lessonId: number | string): Promise<PlayUrlResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const id = Number(lessonId);
      const lesson = mockCourses.flatMap((c) => c.lessons).find((l) => l.id === id);
      if (!lesson || !lesson.video) throw new Error('Mock: Bài học chưa có video.');
      const prog = mockLessonProgress.find((p) => p.lessonId === id);
      return mockDelay({
        lessonId: id,
        courseId: lesson.courseId,
        lessonTitle: lesson.title,
        playUrl: '',
        contentType: lesson.video.contentType,
        durationSec: lesson.video.durationSec,
        fileSizeBytes: lesson.video.fileSizeBytes,
        storageClass: lesson.video.storageClass,
        resumeSecond: prog?.resumeSecond || 0,
        expiresInSeconds: 1800
      });
    }
    const res = await apiClient.request<PlayUrlResponse>(API_ENDPOINTS.LESSONS.PLAY_URL(lessonId));
    return res.data;
  },

  async deleteVideo(lessonId: number | string): Promise<void> {
    if (APP_CONFIG.USE_MOCK) {
      const lesson = mockCourses.flatMap((c) => c.lessons).find((l) => l.id === Number(lessonId));
      if (lesson) {
        lesson.hasPlayableVideo = false;
        lesson.video = null;
      }
      await mockDelay(undefined);
      return;
    }
    await apiClient.request<void>(API_ENDPOINTS.LESSONS.VIDEO(lessonId), { method: 'DELETE' });
  }
};
