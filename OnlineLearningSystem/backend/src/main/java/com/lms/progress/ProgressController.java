package com.lms.progress;

import com.lms.auth.UserPrincipal;
import com.lms.common.ApiResponse;
import com.lms.progress.ProgressDtos.CourseProgressResponse;
import com.lms.progress.ProgressDtos.HeartbeatRequest;
import com.lms.progress.ProgressDtos.LessonProgressResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "5. Learning Progress (DynamoDB)", description = "Video watch heartbeat & resume progress stored in Amazon DynamoDB")
public class ProgressController {

    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @PutMapping("/progress/lessons/{lessonId}")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Save/update video watch heartbeat in DynamoDB and evaluate course completion in RDS")
    public ApiResponse<LessonProgressResponse> recordHeartbeat(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody HeartbeatRequest request
    ) {
        return ApiResponse.ok(
                "Progress saved",
                progressService.recordHeartbeat(principal.getId(), lessonId, request)
        );
    }

    @GetMapping("/courses/{courseId}/progress")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get lesson-by-lesson progress and completion rate for an enrolled course")
    public ApiResponse<CourseProgressResponse> getCourseProgress(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.ok(progressService.getCourseProgress(principal.getId(), courseId));
    }

    @GetMapping("/progress/me")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Query all learning progress records for the current student (Continue Watching)")
    public ApiResponse<List<LessonProgressResponse>> getMyProgress(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(progressService.getMyRecentProgress(principal.getId()));
    }
}
