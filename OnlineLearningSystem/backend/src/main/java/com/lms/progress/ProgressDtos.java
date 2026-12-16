package com.lms.progress;

import com.lms.enrollment.EnrollmentStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class ProgressDtos {

    private ProgressDtos() {
    }

    public record HeartbeatRequest(
            @NotNull(message = "watchedSeconds is required")
            @Min(value = 0, message = "watchedSeconds must be >= 0")
            Integer watchedSeconds,

            @Min(value = 0, message = "durationSeconds must be >= 0")
            Integer durationSeconds
    ) {
    }

    public record LessonProgressResponse(
            String pk,
            String sk,
            Long userId,
            Long courseId,
            Long lessonId,
            String lessonTitle,
            int watchedSeconds,
            int durationSeconds,
            double progressPercent,
            boolean completed,
            int resumeSecond,
            String updatedAt
    ) {
        public static LessonProgressResponse from(LearningProgress progress, String lessonTitle) {
            return new LessonProgressResponse(
                    progress.getPk(),
                    progress.getSk(),
                    progress.getUserId(),
                    progress.getCourseId(),
                    progress.getLessonId(),
                    lessonTitle,
                    progress.getWatchedSeconds() != null ? progress.getWatchedSeconds() : 0,
                    progress.getDurationSeconds() != null ? progress.getDurationSeconds() : 0,
                    progress.getProgressPercent() != null ? progress.getProgressPercent() : 0.0,
                    progress.hasCompleted(),
                    progress.getResumeSecond(),
                    progress.getUpdatedAt()
            );
        }
    }

    public record CourseProgressResponse(
            Long courseId,
            String courseTitle,
            EnrollmentStatus enrollmentStatus,
            int totalLessons,
            long completedLessons,
            double completionRate,
            List<LessonProgressResponse> lessons
    ) {
    }
}
