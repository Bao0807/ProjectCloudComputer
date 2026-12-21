package com.lms.video;

import com.lms.auth.UserPrincipal;
import com.lms.common.ApiResponse;
import com.lms.video.VideoDtos.ConfirmUploadRequest;
import com.lms.video.VideoDtos.PlayUrlResponse;
import com.lms.video.VideoDtos.StorageQuotaResponse;
import com.lms.video.VideoDtos.UploadUrlRequest;
import com.lms.video.VideoDtos.UploadUrlResponse;
import com.lms.video.VideoDtos.VideoMetadataResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "3. Lecture Videos (Amazon S3)", description = "Direct-to-S3 Presigned PUT/GET URLs with 500 MB quota enforcement")
public class VideoController {

    private final VideoService videoService;

    public VideoController(VideoService videoService) {
        this.videoService = videoService;
    }

    @PostMapping("/lessons/{lessonId}/video/upload-url")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Request a 15-minute S3 Presigned PUT URL for direct video upload (prefix: videos/)")
    public ApiResponse<UploadUrlResponse> requestUploadUrl(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UploadUrlRequest request
    ) {
        return ApiResponse.ok(
                "Presigned upload URL generated",
                videoService.requestUploadUrl(lessonId, principal.getId(), request)
        );
    }

    @PostMapping("/lessons/{lessonId}/video/confirm")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Verify uploaded video exists in S3 via HeadObject and mark READY")
    public ApiResponse<VideoMetadataResponse> confirmUpload(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ConfirmUploadRequest request
    ) {
        return ApiResponse.ok(
                "Video upload confirmed and ready to stream",
                videoService.confirmUpload(lessonId, principal.getId(), request)
        );
    }

    @GetMapping("/lessons/{lessonId}/video/play-url")
    @Operation(summary = "Get a 20-minute S3 Presigned GET URL + resumeSecond from DynamoDB (enrolled student or owner)")
    public ApiResponse<PlayUrlResponse> getPlayUrl(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.ok(videoService.getPlayUrl(lessonId, principal));
    }

    @DeleteMapping("/lessons/{lessonId}/video")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Delete lecture video from S3 and RDS to free storage quota")
    public ApiResponse<Void> deleteVideo(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        videoService.deleteVideo(lessonId, principal.getId());
        return ApiResponse.ok("Lecture video deleted", null);
    }

    @GetMapping("/videos/quota")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "Check current system-wide video storage usage against the 500 MB Learner Lab quota (INSTRUCTOR only)")
    public ApiResponse<StorageQuotaResponse> getQuota() {
        return ApiResponse.ok(videoService.getStorageQuota());
    }
}
