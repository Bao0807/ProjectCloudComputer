package com.lms.course;

import com.lms.auth.UserPrincipal;
import com.lms.common.ApiException;
import com.lms.course.CourseDtos.CourseDetailResponse;
import com.lms.course.CourseDtos.CourseSummaryResponse;
import com.lms.course.CourseDtos.CreateCourseRequest;
import com.lms.course.CourseDtos.CreateLessonRequest;
import com.lms.course.CourseDtos.LessonResponse;
import com.lms.course.CourseDtos.ReorderLessonsRequest;
import com.lms.course.CourseDtos.UpdateCourseRequest;
import com.lms.course.CourseDtos.UpdateCourseStatusRequest;
import com.lms.course.CourseDtos.UpdateLessonRequest;
import com.lms.user.Instructor;
import com.lms.user.User;
import com.lms.user.UserRepository;
import com.lms.user.UserRole;
import com.lms.video.S3StorageGateway;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final UserRepository userRepository;
    private final S3StorageGateway s3StorageGateway;

    public CourseService(
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            UserRepository userRepository,
            S3StorageGateway s3StorageGateway
    ) {
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.userRepository = userRepository;
        this.s3StorageGateway = s3StorageGateway;
    }

    @Transactional(readOnly = true)
    public List<CourseSummaryResponse> listCourses(UserPrincipal principal, boolean mineOnly) {
        List<Course> courses;
        if (mineOnly) {
            if (principal == null || principal.getRole() != UserRole.INSTRUCTOR) {
                throw ApiException.forbidden("Only instructors can query their authored courses");
            }
            courses = courseRepository.findAllByInstructorIdWithInstructor(principal.getId());
        } else {
            courses = courseRepository.findAllByStatusWithInstructor(CourseStatus.PUBLISHED);
        }

        return courses.stream()
                .map(c -> new CourseSummaryResponse(
                        c.getId(),
                        c.getTitle(),
                        c.getDescription(),
                        c.getStatus(),
                        c.getInstructor().getId(),
                        c.getInstructor().getFullName(),
                        lessonRepository.countByCourseId(c.getId()),
                        c.getCreatedAt(),
                        c.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public CourseDetailResponse getCourseDetail(Long courseId, UserPrincipal principal) {
        Course course = courseRepository.findByIdWithInstructor(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found: " + courseId));

        boolean isOwner = principal != null && course.isOwnedBy(principal.getId());
        if (course.getStatus() != CourseStatus.PUBLISHED && !isOwner) {
            throw ApiException.forbidden("This course is not publicly available");
        }

        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        return toDetailResponse(course, lessons);
    }

    @Transactional
    public CourseDetailResponse createCourse(Long instructorId, CreateCourseRequest request) {
        Instructor instructor = requireInstructor(instructorId);
        Course course = new Course(
                instructor,
                request.title().trim(),
                request.description() != null ? request.description().trim() : null
        );
        Course saved = courseRepository.save(course);
        return toDetailResponse(saved, List.of());
    }

    @Transactional
    public CourseDetailResponse updateCourse(Long courseId, Long instructorId, UpdateCourseRequest request) {
        Course course = requireOwnedCourse(courseId, instructorId);
        course.updateDetails(
                request.title().trim(),
                request.description() != null ? request.description().trim() : null
        );
        Course saved = courseRepository.save(course);
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        return toDetailResponse(saved, lessons);
    }

    @Transactional
    public CourseDetailResponse updateCourseStatus(Long courseId, Long instructorId, UpdateCourseStatusRequest request) {
        Course course = requireOwnedCourse(courseId, instructorId);
        switch (request.status()) {
            case PUBLISHED -> course.publish();
            case ARCHIVED -> course.archive();
            case DRAFT -> course.revertToDraft();
        }
        Course saved = courseRepository.save(course);
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        return toDetailResponse(saved, lessons);
    }

    @Transactional
    public void deleteCourse(Long courseId, Long instructorId) {
        Course course = requireOwnedCourse(courseId, instructorId);
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        for (Lesson lesson : lessons) {
            if (lesson.getVideo() != null) {
                s3StorageGateway.deleteObjectQuietly(lesson.getVideo().getS3Key());
            }
        }
        courseRepository.delete(course);
    }

    @Transactional
    public LessonResponse addLesson(Long courseId, Long instructorId, CreateLessonRequest request) {
        Course course = requireOwnedCourse(courseId, instructorId);
        int orderIndex = request.orderIndex() != null
                ? request.orderIndex()
                : lessonRepository.findMaxOrderIndexByCourseId(courseId) + 1;

        Lesson lesson = new Lesson(course, request.title().trim(), orderIndex);
        Lesson saved = lessonRepository.save(lesson);
        return LessonResponse.from(saved);
    }

    @Transactional
    public LessonResponse updateLesson(Long lessonId, Long instructorId, UpdateLessonRequest request) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndVideo(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found: " + lessonId));
        verifyOwnership(lesson.getCourse(), instructorId);

        lesson.rename(request.title().trim());
        if (request.orderIndex() != null) {
            lesson.changeOrder(request.orderIndex());
        }
        return LessonResponse.from(lessonRepository.save(lesson));
    }

    @Transactional
    public List<LessonResponse> reorderLessons(Long courseId, Long instructorId, ReorderLessonsRequest request) {
        requireOwnedCourse(courseId, instructorId);
        List<Lesson> existing = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        Map<Long, Lesson> byId = existing.stream()
                .collect(Collectors.toMap(Lesson::getId, Function.identity()));

        if (request.lessonIds().size() != existing.size()
                || !byId.keySet().containsAll(request.lessonIds())) {
            throw ApiException.badRequest("lessonIds must contain every lesson of the course exactly once");
        }

        int index = 1;
        for (Long lessonId : request.lessonIds()) {
            byId.get(lessonId).changeOrder(index++);
        }
        lessonRepository.saveAll(existing);
        return lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId).stream()
                .map(LessonResponse::from)
                .toList();
    }

    @Transactional
    public void deleteLesson(Long lessonId, Long instructorId) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndVideo(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found: " + lessonId));
        verifyOwnership(lesson.getCourse(), instructorId);

        if (lesson.getVideo() != null) {
            s3StorageGateway.deleteObjectQuietly(lesson.getVideo().getS3Key());
        }
        lessonRepository.delete(lesson);
    }

    private Instructor requireInstructor(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found: " + userId));
        if (!(user instanceof Instructor instructor)) {
            throw ApiException.forbidden("Only instructors can manage courses");
        }
        return instructor;
    }

    private Course requireOwnedCourse(Long courseId, Long instructorId) {
        Course course = courseRepository.findByIdWithInstructor(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found: " + courseId));
        verifyOwnership(course, instructorId);
        return course;
    }

    private void verifyOwnership(Course course, Long instructorId) {
        User user = userRepository.findById(instructorId)
                .orElseThrow(() -> ApiException.notFound("User not found: " + instructorId));
        if (!user.canManageCourse(course)) {
            throw ApiException.forbidden("You do not own this course");
        }
    }

    private CourseDetailResponse toDetailResponse(Course course, List<Lesson> lessons) {
        int totalDurationSec = lessons.stream()
                .filter(l -> l.getVideo() != null && l.getVideo().isReadyToStream())
                .mapToInt(l -> l.getVideo().getDurationSec())
                .sum();
        long totalStorageBytes = lessons.stream()
                .filter(l -> l.getVideo() != null)
                .mapToLong(l -> l.getVideo().getFileSizeBytes())
                .sum();

        return new CourseDetailResponse(
                course.getId(),
                course.getTitle(),
                course.getDescription(),
                course.getStatus(),
                course.getInstructor().getId(),
                course.getInstructor().getFullName(),
                lessons.size(),
                totalDurationSec,
                totalStorageBytes,
                course.getCreatedAt(),
                course.getUpdatedAt(),
                lessons.stream().map(LessonResponse::from).toList()
        );
    }
}
