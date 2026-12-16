package com.lms.enrollment;

import java.time.Instant;

public final class EnrollmentDtos {

    private EnrollmentDtos() {
    }

    public record EnrollmentResponse(
            Long id,
            Long courseId,
            String courseTitle,
            String instructorName,
            EnrollmentStatus status,
            int totalLessons,
            long completedLessons,
            double completionRate,
            Instant enrolledAt,
            Instant completedAt
    ) {
    }
}
