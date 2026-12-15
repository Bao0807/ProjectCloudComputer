package com.lms.video;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public final class VideoDtos {

    private VideoDtos() {
    }

    public record UploadUrlRequest(
            @NotBlank(message = "contentType is required (video/mp4 or video/webm)")
            String contentType,

            @NotNull(message = "fileSizeBytes is required")
            @Min(value = 1, message = "fileSizeBytes must be > 0")
            Long fileSizeBytes
    ) {
    }

    public record UploadUrlResponse(
            Long lessonId,
            String bucketName,
            String s3Key,
            String uploadUrl,
            String httpMethod,
            String contentType,
            long expiresInSeconds,
            long remainingQuotaBytes
    ) {
    }

    public record ConfirmUploadRequest(
            @NotNull(message = "durationSec is required")
            @Min(value = 0, message = "durationSec must be >= 0")
            Integer durationSec
    ) {
    }

    public record VideoMetadataResponse(
            Long id,
            Long lessonId,
            String s3Key,
            long fileSizeBytes,
            double fileSizeMB,
            int durationSec,
            String contentType,
            StorageClass storageClass,
            VideoUploadStatus uploadStatus,
            Instant uploadedAt
    ) {
        public static VideoMetadataResponse from(LectureVideo video) {
            return new VideoMetadataResponse(
                    video.getId(),
                    video.getLesson().getId(),
                    video.getS3Key(),
                    video.getFileSizeBytes(),
                    video.getFileSizeMB(),
                    video.getDurationSec(),
                    video.getContentType(),
                    video.getStorageClass(),
                    video.getUploadStatus(),
                    video.getUploadedAt()
            );
        }
    }

    public record PlayUrlResponse(
            Long lessonId,
            Long courseId,
            String lessonTitle,
            String playUrl,
            String contentType,
            int durationSec,
            long fileSizeBytes,
            StorageClass storageClass,
            int resumeSecond,
            long expiresInSeconds
    ) {
    }

    public record StorageQuotaResponse(
            long usedBytes,
            double usedMB,
            long maxQuotaBytes,
            double maxQuotaMB,
            long remainingBytes,
            double remainingMB,
            long readyVideoCount
    ) {
    }
}
