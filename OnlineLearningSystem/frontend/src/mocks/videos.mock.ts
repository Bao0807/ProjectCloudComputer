import type { StorageQuotaResponse } from '@common/types';
import { mockCourses } from './courses.mock';

export const MOCK_MAX_QUOTA_BYTES = 500 * 1024 * 1024;

export function buildMockQuota(): StorageQuotaResponse {
  const videos = mockCourses.flatMap((c) => c.lessons.map((l) => l.video).filter(Boolean));
  const usedBytes = videos.reduce((sum, v) => sum + (v?.fileSizeBytes || 0), 0);
  const remainingBytes = Math.max(0, MOCK_MAX_QUOTA_BYTES - usedBytes);
  return {
    usedBytes,
    usedMB: Number((usedBytes / (1024 * 1024)).toFixed(2)),
    maxQuotaBytes: MOCK_MAX_QUOTA_BYTES,
    maxQuotaMB: 500,
    remainingBytes,
    remainingMB: Number((remainingBytes / (1024 * 1024)).toFixed(2)),
    readyVideoCount: videos.filter((v) => v?.uploadStatus === 'READY').length
  };
}
