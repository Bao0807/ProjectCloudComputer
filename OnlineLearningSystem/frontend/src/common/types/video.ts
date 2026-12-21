export type StorageClass = 'STANDARD' | 'STANDARD_IA' | 'GLACIER' | string;
export type VideoUploadStatus = 'PENDING' | 'READY' | 'FAILED';

export interface UploadUrlRequest {
  contentType: string;
  fileSizeBytes: number;
}

export interface UploadUrlResponse {
  lessonId: number;
  bucketName: string;
  s3Key: string;
  uploadUrl: string;
  httpMethod: string;
  contentType: string;
  expiresInSeconds: number;
  remainingQuotaBytes: number;
}

export interface ConfirmUploadRequest {
  durationSec: number;
}

export interface VideoMetadataResponse {
  id: number;
  lessonId: number;
  s3Key: string | null;
  fileSizeBytes: number;
  fileSizeMB: number;
  durationSec: number;
  contentType: string;
  storageClass: StorageClass;
  uploadStatus: VideoUploadStatus;
  uploadedAt: string | null;
}

export interface PlayUrlResponse {
  lessonId: number;
  courseId: number;
  lessonTitle: string;
  playUrl: string;
  contentType: string;
  durationSec: number;
  fileSizeBytes: number;
  storageClass: StorageClass;
  resumeSecond: number;
  expiresInSeconds: number;
}

export interface StorageQuotaResponse {
  usedBytes: number;
  usedMB: number;
  maxQuotaBytes: number;
  maxQuotaMB: number;
  remainingBytes: number;
  remainingMB: number;
  readyVideoCount: number;
}
