package com.lms.progress;

import com.lms.common.ApiException;
import com.lms.course.Course;
import com.lms.course.CourseRepository;
import com.lms.course.Lesson;
import com.lms.course.LessonRepository;
import com.lms.enrollment.Enrollment;
import com.lms.enrollment.EnrollmentRepository;
import com.lms.enrollment.EnrollmentStatus;
import com.lms.progress.ProgressDtos.CourseProgressResponse;
import com.lms.progress.ProgressDtos.HeartbeatRequest;
import com.lms.progress.ProgressDtos.LessonProgressResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ProgressService {

    private final LearningProgressRepository progressRepository;
    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public ProgressService(
            LearningProgressRepository progressRepository,
            LessonRepository lessonRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.progressRepository = progressRepository;
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional
    public LessonProgressResponse recordHeartbeat(Long studentId, Long lessonId, HeartbeatRequest request) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndVideo(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found: " + lessonId));
        Long courseId = lesson.getCourse().getId();

        Enrollment enrollment = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .filter(Enrollment::isActive)
                .orElseThrow(() -> ApiException.forbidden("You must be actively enrolled in this course to record progress"));

        if (!lesson.hasPlayableVideo()) {
            throw ApiException.badRequest("Lesson video must be READY before recording progress");
        }
        int effectiveDuration = lesson.getVideo().getDurationSec();
        if (effectiveDuration <= 0) {
            throw ApiException.badRequest("Lesson video has no valid duration recorded");
        }
        LearningProgress progress = progressRepository.findByUserAndLesson(studentId, courseId, lessonId)
                .orElseGet(() -> new LearningProgress(studentId, courseId, lessonId));

        progress.updatePosition(request.watchedSeconds(), effectiveDuration);
        progressRepository.save(progress);

        // Evaluate only lessons that currently exist in RDS to avoid orphaned DynamoDB items skewing completion
        Set<Long> validLessonIds = new HashSet<>(lessonRepository.findIdsByCourseId(courseId));
        List<LearningProgress> courseProgress = progressRepository.findByUserAndCourse(studentId, courseId);
        long completedLessons = courseProgress.stream()
                .filter(lp -> lp.hasCompleted() && validLessonIds.contains(lp.getLessonId()))
                .count();

        EnrollmentStatus beforeStatus = enrollment.getStatus();
        enrollment.evaluateCompletion(completedLessons, validLessonIds.size());
        if (enrollment.getStatus() != beforeStatus) {
            enrollmentRepository.save(enrollment);
        }

        return LessonProgressResponse.from(progress, lesson.getTitle());
    }

    @Transactional(readOnly = true)
    public CourseProgressResponse getCourseProgress(Long studentId, Long courseId) {
        Course course = courseRepository.findByIdWithInstructor(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found: " + courseId));

        Enrollment enrollment = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .filter(Enrollment::isActive)
                .orElseThrow(() -> ApiException.forbidden("You are not enrolled in this course"));

        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        Map<Long, LearningProgress> progressByLessonId = progressRepository.findByUserAndCourse(studentId, courseId)
                .stream()
                .collect(Collectors.toMap(LearningProgress::getLessonId, Function.identity(), (a, b) -> b));

        List<LessonProgressResponse> lessonResponses = lessons.stream()
                .map(lesson -> {
                    LearningProgress lp = progressByLessonId.getOrDefault(
                            lesson.getId(),
                            new LearningProgress(studentId, courseId, lesson.getId())
                    );
                    return LessonProgressResponse.from(lp, lesson.getTitle());
                })
                .toList();

        long completedLessons = lessonResponses.stream().filter(LessonProgressResponse::completed).count();
        double completionRate = enrollment.calculateCompletionRate(completedLessons, lessons.size());

        return new CourseProgressResponse(
                course.getId(),
                course.getTitle(),
                enrollment.getStatus(),
                lessons.size(),
                completedLessons,
                completionRate,
                lessonResponses
        );
    }

    @Transactional(readOnly = true)
    public List<LessonProgressResponse> getMyRecentProgress(Long userId) {
        return progressRepository.findByUser(userId).stream()
                .map(lp -> LessonProgressResponse.from(lp, null))
                .toList();
    }
}
