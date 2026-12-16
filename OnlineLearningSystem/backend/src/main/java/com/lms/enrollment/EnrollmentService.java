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

import java.util.List;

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

        int totalLessons = lessonRepository.countByCourseId(courseId);
        return toResponse(enrollment, totalLessons, 0L);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(Long studentId) {
        List<Enrollment> enrollments = enrollmentRepository.findAllByStudentIdWithCourse(studentId);
        return enrollments.stream()
                .map(enrollment -> {
                    Long courseId = enrollment.getCourse().getId();
                    int totalLessons = lessonRepository.countByCourseId(courseId);
                    long completedLessons = countCompletedLessonsSafely(studentId, courseId);
                    return toResponse(enrollment, totalLessons, completedLessons);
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

    private long countCompletedLessonsSafely(Long studentId, Long courseId) {
        try {
            return progressRepository.findByUserAndCourse(studentId, courseId).stream()
                    .filter(LearningProgress::hasCompleted)
                    .count();
        } catch (Exception ex) {
            log.warn("Could not read DynamoDB progress for student={}, course={}: {}",
                    studentId, courseId, ex.getMessage());
            return 0L;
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
