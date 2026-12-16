package com.lms.course;

import com.lms.auth.UserPrincipal;
import com.lms.common.ApiResponse;
import com.lms.course.CourseDtos.LessonResponse;
import com.lms.course.CourseDtos.UpdateLessonRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/lessons")
@Tag(name = "2. Courses & Lessons")
public class LessonController {

    private final CourseService courseService;

    public LessonController(CourseService courseService) {
        this.courseService = courseService;
    }

    @PutMapping("/{lessonId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Rename or change orderIndex of a lesson (owner INSTRUCTOR only)")
    public ApiResponse<LessonResponse> updateLesson(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateLessonRequest request
    ) {
        return ApiResponse.ok("Lesson updated", courseService.updateLesson(lessonId, principal.getId(), request));
    }

    @DeleteMapping("/{lessonId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Delete a lesson and its associated video from S3")
    public ApiResponse<Void> deleteLesson(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        courseService.deleteLesson(lessonId, principal.getId());
        return ApiResponse.ok("Lesson deleted", null);
    }
}
