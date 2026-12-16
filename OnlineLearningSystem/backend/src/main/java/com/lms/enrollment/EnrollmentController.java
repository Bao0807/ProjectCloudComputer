package com.lms.enrollment;

import com.lms.auth.UserPrincipal;
import com.lms.common.ApiResponse;
import com.lms.enrollment.EnrollmentDtos.EnrollmentResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "4. Enrollments", description = "Student course enrollment & completion tracking")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @PostMapping("/courses/{courseId}/enroll")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Enroll the current STUDENT into a PUBLISHED course")
    public ResponseEntity<ApiResponse<EnrollmentResponse>> enroll(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        EnrollmentResponse response = enrollmentService.enroll(principal.getId(), courseId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Enrolled successfully", response));
    }

    @GetMapping("/enrollments/my")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "List all courses enrolled by the current STUDENT with DynamoDB completion rates")
    public ApiResponse<List<EnrollmentResponse>> myEnrollments(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(enrollmentService.getMyEnrollments(principal.getId()));
    }

    @PatchMapping("/enrollments/{courseId}/cancel")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Cancel enrollment in a course")
    public ApiResponse<EnrollmentResponse> cancelEnrollment(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.ok(
                "Enrollment cancelled",
                enrollmentService.cancelEnrollment(principal.getId(), courseId)
        );
    }
}
