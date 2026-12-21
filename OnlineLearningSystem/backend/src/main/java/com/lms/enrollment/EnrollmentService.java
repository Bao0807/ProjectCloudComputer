package com.lms.enrollment;

import com.lms.common.ApiException;
import com.lms.course.Course;
import com.lms.course.CourseRepository;
import com.lms.course.CourseStatus;
import com.lms.course.LessonRepository;
import com.lms.enrollment.EnrollmentDtos.EnrollmentResponse;
import com.lms.progress.LearningProgress;
import com.lms.progress.LearningProgressRepository;
import com.lms.user.Student;
import com.lms.user.User;
import com.lms.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class EnrollmentService {

    private static final Logger log = LoggerFactory.getLogger(EnrollmentService.class);

    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final UserRepository userRepository;
    private final LearningProgressRepository progressRepository;

    public EnrollmentService(
            EnrollmentRepository enrollmentRepository,
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            UserRepository userRepository,
            LearningProgressRepository progressRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.userRepository = userRepository;
        this.progressRepository = progressRepository;
    }

    @Transactional
    public EnrollmentResponse enroll(Long studentId, Long courseId) {
        User user = userRepository.findById(studentId)
                .orElseThrow(() -> ApiException.notFound("User not found: " + studentId));
        if (!(user instanceof Student student)) {
            throw ApiException.forbidden("Only students can enroll in courses");
        }

        Course course = courseRepository.findByIdWithInstructor(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found: " + courseId));
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw ApiException.badRequest("Only PUBLISHED courses can be enrolled in");
        }

        Enrollment enrollment = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .map(existing -> {
                    if (existing.isActive()) {
                        throw ApiException.conflict("You are already enrolled in this course");
                    }
                    existing.reactivate();
                    return enrollmentRepository.save(existing);
                })
                .orElseGet(() -> enrollmentRepository.save(new Enrollment(student, course)));

        List<Long> validLessonIds = lessonRepository.findIdsByCourseId(courseId);
        long completedLessons = countCompletedLessonsSafely(studentId, courseId, new HashSet<>(validLessonIds));
        return toResponse(enrollment, validLessonIds.size(), completedLessons);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(Long studentId) {
        List<Enrollment> enrollments = enrollmentRepository.findAllByStudentIdWithCourse(studentId);
        if (enrollments.isEmpty()) {
            return List.of();
        }

        List<Long> courseIds = enrollments.stream().map(e -> e.getCourse().getId()).toList();
        Map<Long, Set<Long>> validLessonIdsByCourse = new HashMap<>();
        for (Object[] row : lessonRepository.findCourseAndLessonIdsByCourseIds(courseIds)) {
            long cId = ((Number) row[0]).longValue();
            long lId = ((Number) row[1]).longValue();
            validLessonIdsByCourse.computeIfAbsent(cId, ignored -> new HashSet<>()).add(lId);
        }

        // Single DynamoDB Query per student instead of one Query per enrollment
        Map<Long, List<LearningProgress>> progressByCourse = fetchProgressGroupedByCourseSafely(studentId);

        return enrollments.stream()
                .map(enrollment -> {
                    Long courseId = enrollment.getCourse().getId();
                    Set<Long> validLessonIds = validLessonIdsByCourse.getOrDefault(courseId, Set.of());
                    long completedLessons = progressByCourse.getOrDefault(courseId, List.of()).stream()
                            .filter(lp -> lp.hasCompleted() && validLessonIds.contains(lp.getLessonId()))
                            .count();
                    return toResponse(enrollment, validLessonIds.size(), completedLessons);
                })
                .toList();
    }

    @Transactional
    public EnrollmentResponse cancelEnrollment(Long studentId, Long courseId) {
        Enrollment enrollment = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .orElseThrow(() -> ApiException.notFound("Enrollment not found for course: " + courseId));
        if (enrollment.getStatus() == EnrollmentStatus.CANCELLED) {
            throw ApiException.badRequest("Enrollment is already cancelled");
        }
        enrollment.cancel();
        Enrollment saved = enrollmentRepository.save(enrollment);
        int totalLessons = lessonRepository.countByCourseId(courseId);
        return toResponse(saved, totalLessons, 0L);
    }

    private long countCompletedLessonsSafely(Long studentId, Long courseId, Set<Long> validLessonIds) {
        if (validLessonIds.isEmpty()) {
            return 0L;
        }
        try {
            return progressRepository.findByUserAndCourse(studentId, courseId).stream()
                    .filter(lp -> lp.hasCompleted() && validLessonIds.contains(lp.getLessonId()))
                    .count();
        } catch (Exception ex) {
            log.warn("Could not read DynamoDB progress for student={}, course={}: {}",
                    studentId, courseId, ex.getMessage());
            return 0L;
        }
    }

    private Map<Long, List<LearningProgress>> fetchProgressGroupedByCourseSafely(Long studentId) {
        try {
            return progressRepository.findByUser(studentId).stream()
                    .collect(Collectors.groupingBy(LearningProgress::getCourseId));
        } catch (Exception ex) {
            log.warn("Could not read DynamoDB progress for student={}: {}", studentId, ex.getMessage());
            return Collections.emptyMap();
        }
    }

    private EnrollmentResponse toResponse(Enrollment enrollment, int totalLessons, long completedLessons) {
        return new EnrollmentResponse(
                enrollment.getId(),
                enrollment.getCourse().getId(),
                enrollment.getCourse().getTitle(),
                enrollment.getCourse().getInstructor().getFullName(),
                enrollment.getStatus(),
                totalLessons,
                completedLessons,
                enrollment.calculateCompletionRate(completedLessons, totalLessons),
                enrollment.getEnrolledAt(),
                enrollment.getCompletedAt()
        );
    }
}
