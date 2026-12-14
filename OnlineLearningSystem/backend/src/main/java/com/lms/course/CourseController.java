package com.lms.course;

import com.lms.auth.UserPrincipal;
import com.lms.common.ApiResponse;
import com.lms.course.CourseDtos.CourseDetailResponse;
import com.lms.course.CourseDtos.CourseSummaryResponse;
import com.lms.course.CourseDtos.CreateCourseRequest;
import com.lms.course.CourseDtos.CreateLessonRequest;
import com.lms.course.CourseDtos.LessonResponse;
import com.lms.course.CourseDtos.ReorderLessonsRequest;
import com.lms.course.CourseDtos.UpdateCourseRequest;
import com.lms.course.CourseDtos.UpdateCourseStatusRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/courses")
@Tag(name = "2. Courses & Lessons", description = "Course and lesson CRUD stored in Amazon RDS PostgreSQL")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping
    @Operation(summary = "List PUBLISHED courses (or instructor's own courses with ?mine=true)")
    public ApiResponse<List<CourseSummaryResponse>> listCourses(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "false") boolean mine
    ) {
        return ApiResponse.ok(courseService.listCourses(principal, mine));
    }

    @GetMapping("/{courseId}")
    @Operation(summary = "Get course details and ordered lessons")
    public ApiResponse<CourseDetailResponse> getCourse(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.ok(courseService.getCourseDetail(courseId, principal));
    }

    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Create a new DRAFT course (INSTRUCTOR only)")
    public ResponseEntity<ApiResponse<CourseDetailResponse>> createCourse(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateCourseRequest request
    ) {
        CourseDetailResponse created = courseService.createCourse(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Course created", created));
    }

    @PutMapping("/{courseId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Update course title and description (owner INSTRUCTOR only)")
    public ApiResponse<CourseDetailResponse> updateCourse(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateCourseRequest request
    ) {
        return ApiResponse.ok("Course updated", courseService.updateCourse(courseId, principal.getId(), request));
    }

    @PatchMapping("/{courseId}/status")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Change course status: DRAFT, PUBLISHED, or ARCHIVED")
    public ApiResponse<CourseDetailResponse> updateStatus(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateCourseStatusRequest request
    ) {
        return ApiResponse.ok("Course status updated", courseService.updateCourseStatus(courseId, principal.getId(), request));
    }

    @DeleteMapping("/{courseId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Delete a course and clean up its lecture videos on S3")
    public ApiResponse<Void> deleteCourse(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        courseService.deleteCourse(courseId, principal.getId());
        return ApiResponse.ok("Course deleted", null);
    }

    @PostMapping("/{courseId}/lessons")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Add a new lesson to a course (owner INSTRUCTOR only)")
    public ResponseEntity<ApiResponse<LessonResponse>> addLesson(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateLessonRequest request
    ) {
        LessonResponse created = courseService.addLesson(courseId, principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Lesson added", created));
    }

    @PutMapping("/{courseId}/lessons/reorder")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Reorder all lessons inside a course")
    public ApiResponse<List<LessonResponse>> reorderLessons(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ReorderLessonsRequest request
    ) {
        return ApiResponse.ok("Lessons reordered", courseService.reorderLessons(courseId, principal.getId(), request));
    }
}
