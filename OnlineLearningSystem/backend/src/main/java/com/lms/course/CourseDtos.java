package com.lms.course;

import com.lms.video.LectureVideo;
import com.lms.video.StorageClass;
import com.lms.video.VideoUploadStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class CourseDtos {

    private CourseDtos() {
    }

    public record CreateCourseRequest(
            @NotBlank(message = "Course title is required")
            @Size(min = 3, max = 200, message = "Title must be between 3 and 200 characters")
            String title,

            @Size(max = 5000, message = "Description must not exceed 5000 characters")
            String description
    ) {
    }

    public record UpdateCourseRequest(
            @NotBlank(message = "Course title is required")
            @Size(min = 3, max = 200)
            String title,

            @Size(max = 5000)
            String description
    ) {
    }

    public record UpdateCourseStatusRequest(
            @NotNull(message = "Status is required (DRAFT, PUBLISHED, ARCHIVED)")
            CourseStatus status
    ) {
    }

    public record CreateLessonRequest(
            @NotBlank(message = "Lesson title is required")
            @Size(min = 2, max = 200)
            String title,

            @Min(value = 1, message = "orderIndex must be >= 1")
            Integer orderIndex
    ) {
    }

    public record UpdateLessonRequest(
            @NotBlank(message = "Lesson title is required")
            @Size(min = 2, max = 200)
            String title,

            @Min(value = 1, message = "orderIndex must be >= 1")
            Integer orderIndex
    ) {
    }

    public record ReorderLessonsRequest(
            @NotEmpty(message = "lessonIds list must not be empty")
            List<Long> lessonIds
    ) {
    }

    public record VideoSummary(
            Long id,
            String s3Key,
            long fileSizeBytes,
            double fileSizeMB,
            int durationSec,
            String contentType,
            StorageClass storageClass,
            VideoUploadStatus uploadStatus,
            Instant uploadedAt
    ) {
        public static VideoSummary from(LectureVideo video) {
            return from(video, true);
        }

        public static VideoSummary from(LectureVideo video, boolean includeInternalMetadata) {
            if (video == null) {
                return null;
            }
            return new VideoSummary(
                    video.getId(),
                    includeInternalMetadata ? video.getS3Key() : null,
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

    public record LessonResponse(
            Long id,
            Long courseId,
            String title,
            int orderIndex,
            boolean hasPlayableVideo,
            VideoSummary video,
            Instant createdAt
    ) {
        public static LessonResponse from(Lesson lesson) {
            return from(lesson, true);
        }

        public static LessonResponse from(Lesson lesson, boolean includeInternalMetadata) {
            return new LessonResponse(
                    lesson.getId(),
                    lesson.getCourse().getId(),
                    lesson.getTitle(),
                    lesson.getOrderIndex(),
                    lesson.hasPlayableVideo(),
                    VideoSummary.from(lesson.getVideo(), includeInternalMetadata),
                    lesson.getCreatedAt()
            );
        }
    }

    public record CourseSummaryResponse(
            Long id,
            String title,
            String description,
            CourseStatus status,
            Long instructorId,
            String instructorName,
            int lessonCount,
            int readyVideoCount,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record CourseDetailResponse(
            Long id,
            String title,
            String description,
            CourseStatus status,
            Long instructorId,
            String instructorName,
            int totalLessons,
            int totalDurationSec,
            long totalStorageBytes,
            Instant createdAt,
            Instant updatedAt,
            List<LessonResponse> lessons
    ) {
    }
}
