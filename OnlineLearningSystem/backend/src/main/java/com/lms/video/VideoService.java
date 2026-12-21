package com.lms.video;

import com.lms.auth.UserPrincipal;
import com.lms.common.ApiException;
import com.lms.config.AppProperties;
import com.lms.course.Course;
import com.lms.course.Lesson;
import com.lms.course.LessonRepository;
import com.lms.enrollment.EnrollmentRepository;
import com.lms.enrollment.EnrollmentStatus;
import com.lms.progress.LearningProgress;
import com.lms.progress.LearningProgressRepository;
import com.lms.user.User;
import com.lms.user.UserRepository;
import com.lms.video.VideoDtos.ConfirmUploadRequest;
import com.lms.video.VideoDtos.PlayUrlResponse;
import com.lms.video.VideoDtos.StorageQuotaResponse;
import com.lms.video.VideoDtos.UploadUrlRequest;
import com.lms.video.VideoDtos.UploadUrlResponse;
import com.lms.video.VideoDtos.VideoMetadataResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

@Service
public class VideoService {

    private static final Logger log = LoggerFactory.getLogger(VideoService.class);
    private static final List<VideoUploadStatus> QUOTA_COUNTED_STATUSES =
            List.of(VideoUploadStatus.PENDING, VideoUploadStatus.READY);
    private static final List<EnrollmentStatus> PLAYABLE_ENROLLMENT_STATUSES =
            List.of(EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED);

    private final LessonRepository lessonRepository;
    private final LectureVideoRepository lectureVideoRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final LearningProgressRepository progressRepository;
    private final S3StorageGateway s3StorageGateway;
    private final AppProperties properties;

    public VideoService(
            LessonRepository lessonRepository,
            LectureVideoRepository lectureVideoRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository,
            LearningProgressRepository progressRepository,
            S3StorageGateway s3StorageGateway,
            AppProperties properties
    ) {
        this.lessonRepository = lessonRepository;
        this.lectureVideoRepository = lectureVideoRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.progressRepository = progressRepository;
        this.s3StorageGateway = s3StorageGateway;
        this.properties = properties;
    }

    @Transactional
    public UploadUrlResponse requestUploadUrl(Long lessonId, Long instructorId, UploadUrlRequest request) {
        Lesson lesson = requireOwnedLesson(lessonId, instructorId);
        String normalizedContentType = LectureVideo.normalizeContentType(request.contentType());

        long maxSingleBytes = properties.aws().s3().maxVideoSizeBytes();
        long maxTotalQuotaBytes = properties.aws().s3().totalStorageQuotaBytes();

        String s3Key = buildVideoKey(lesson.getCourse().getId(), lesson.getId(), normalizedContentType);
        LectureVideo candidate = new LectureVideo(lesson, s3Key, request.fileSizeBytes(), normalizedContentType);
        candidate.validateMetadata(maxSingleBytes);

        long usedByOthers = lectureVideoRepository.sumFileSizeBytesByStatusInExcludingLesson(
                QUOTA_COUNTED_STATUSES, lessonId
        );
        LectureVideo existing = lesson.getVideo();
        // When replacing an already READY video, account for max(existingSize, newSize) so quota isn't double-counted
        long effectiveLessonBytes = (existing != null && existing.isReadyToStream())
                ? Math.max(existing.getFileSizeBytes(), request.fileSizeBytes())
                : request.fileSizeBytes();

        if (usedByOthers + effectiveLessonBytes > maxTotalQuotaBytes) {
            throw ApiException.payloadTooLarge(String.format(
                    "Storage quota exceeded (max %.2f MB). Currently used: %.2f MB, remaining: %.2f MB",
                    toMB(maxTotalQuotaBytes),
                    toMB(usedByOthers),
                    toMB(Math.max(0, maxTotalQuotaBytes - usedByOthers))
            ));
        }

        if (existing != null) {
            if (existing.isReadyToStream()) {
                // Keep the currently READY video intact until the new upload is confirmed via HeadObject
                String stalePendingKey = existing.getPendingS3Key();
                existing.stageReplacement(s3Key, request.fileSizeBytes(), normalizedContentType);
                lectureVideoRepository.save(existing);
                s3StorageGateway.deleteObjectsAfterCommit(stalePendingKey);
            } else {
                String previousKey = existing.getS3Key();
                String stalePendingKey = existing.getPendingS3Key();
                existing.resetForReplacement(s3Key, request.fileSizeBytes(), normalizedContentType);
                lectureVideoRepository.save(existing);
                s3StorageGateway.deleteObjectsAfterCommit(previousKey, stalePendingKey);
            }
        } else {
            lesson.attachVideo(candidate);
            lectureVideoRepository.save(candidate);
        }

        Duration ttl = Duration.ofMinutes(properties.aws().s3().uploadUrlExpirationMinutes());
        String uploadUrl = s3StorageGateway.generatePresignedUploadUrl(s3Key, normalizedContentType, ttl);
        long remainingAfter = Math.max(0, maxTotalQuotaBytes - (usedByOthers + effectiveLessonBytes));

        log.info("Issued S3 presigned upload URL for lessonId={}, s3Key={}, declaredBytes={}, replacingReady={}",
                lessonId, s3Key, request.fileSizeBytes(), existing != null && existing.isReadyToStream());

        return new UploadUrlResponse(
                lessonId,
                s3StorageGateway.getBucketName(),
                s3Key,
                uploadUrl,
                "PUT",
                normalizedContentType,
                ttl.toSeconds(),
                remainingAfter
        );
    }

    @Transactional(noRollbackFor = ApiException.class)
    public VideoMetadataResponse confirmUpload(Long lessonId, Long instructorId, ConfirmUploadRequest request) {
        Lesson lesson = requireOwnedLesson(lessonId, instructorId);
        LectureVideo video = lectureVideoRepository.findByLessonId(lessonId)
                .orElseThrow(() -> ApiException.notFound("No pending video upload found for lesson: " + lessonId));

        boolean isReplacement = video.hasPendingReplacement();
        String targetKey = isReplacement ? video.getPendingS3Key() : video.getS3Key();
        long fallbackSizeBytes = isReplacement && video.getPendingFileSizeBytes() != null
                ? video.getPendingFileSizeBytes()
                : video.getFileSizeBytes();
        String fallbackContentType = isReplacement && video.getPendingContentType() != null
                ? video.getPendingContentType()
                : video.getContentType();

        HeadObjectResponse head = s3StorageGateway.headObject(targetKey)
                .orElseThrow(() -> {
                    if (isReplacement) {
                        video.clearPendingReplacement();
                    } else {
                        video.markFailed();
                    }
                    lectureVideoRepository.save(video);
                    return ApiException.badRequest("Video object not found in S3. Upload the file to uploadUrl before confirming.");
                });

        String verifiedContentType = LectureVideo.normalizeContentType(head.contentType());
        if (verifiedContentType != null && !verifiedContentType.isBlank()
                && !LectureVideo.ALLOWED_CONTENT_TYPES.contains(verifiedContentType)) {
            rejectInvalidUploadedObject(video, isReplacement, targetKey);
            throw ApiException.badRequest("Uploaded S3 object has unsupported Content-Type: " + verifiedContentType
                    + ". Allowed: " + LectureVideo.ALLOWED_CONTENT_TYPES);
        }
        String effectiveContentType = (verifiedContentType != null && !verifiedContentType.isBlank())
                ? verifiedContentType
                : fallbackContentType;

        long actualSizeBytes = head.contentLength() != null ? head.contentLength() : fallbackSizeBytes;
        long maxSingleBytes = properties.aws().s3().maxVideoSizeBytes();
        long maxTotalQuotaBytes = properties.aws().s3().totalStorageQuotaBytes();
        long usedByOthers = lectureVideoRepository.sumFileSizeBytesByStatusInExcludingLesson(
                QUOTA_COUNTED_STATUSES, lessonId
        );

        if (actualSizeBytes <= 0 || actualSizeBytes > maxSingleBytes || (usedByOthers + actualSizeBytes) > maxTotalQuotaBytes) {
            rejectInvalidUploadedObject(video, isReplacement, targetKey);
            throw ApiException.payloadTooLarge("Uploaded S3 object exceeds allowed size or 500 MB storage quota and has been removed");
        }

        StorageClass storageClass = "STANDARD_IA".equalsIgnoreCase(head.storageClassAsString())
                ? StorageClass.STANDARD_IA
                : StorageClass.STANDARD;

        String previousReadyKey = null;
        if (isReplacement) {
            previousReadyKey = video.getS3Key();
            video.commitPendingReplacement(request.durationSec(), actualSizeBytes, effectiveContentType, storageClass);
        } else {
            video.markReady(request.durationSec(), actualSizeBytes, storageClass);
        }
        LectureVideo saved = lectureVideoRepository.save(video);
        if (previousReadyKey != null) {
            s3StorageGateway.deleteObjectsAfterCommit(previousReadyKey);
        }

        log.info("Confirmed S3 lecture video for lessonId={}, s3Key={}, actualBytes={}, durationSec={}, replaced={}",
                lessonId, saved.getS3Key(), actualSizeBytes, saved.getDurationSec(), isReplacement);

        return VideoMetadataResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PlayUrlResponse getPlayUrl(Long lessonId, UserPrincipal principal) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndVideo(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found: " + lessonId));
        Course course = lesson.getCourse();

        boolean isOwner = course.isOwnedBy(principal.getId());
        boolean isEnrolled = enrollmentRepository.existsByStudentIdAndCourseIdAndStatusIn(
                principal.getId(), course.getId(), PLAYABLE_ENROLLMENT_STATUSES
        );

        if (!isOwner && !isEnrolled) {
            throw ApiException.forbidden("You must enroll in this course to stream its lecture videos");
        }

        if (!lesson.hasPlayableVideo()) {
            throw ApiException.notFound("No ready lecture video is available for lesson: " + lessonId);
        }

        LectureVideo video = lesson.getVideo();
        int resumeSecond = fetchResumeSecondSafely(principal.getId(), course.getId(), lessonId);
        Duration ttl = Duration.ofMinutes(properties.aws().s3().playUrlExpirationMinutes());
        String playUrl = s3StorageGateway.generatePresignedPlayUrl(video.getS3Key(), ttl);

        return new PlayUrlResponse(
                lesson.getId(),
                course.getId(),
                lesson.getTitle(),
                playUrl,
                video.getContentType(),
                video.getDurationSec(),
                video.getFileSizeBytes(),
                video.getStorageClass(),
                resumeSecond,
                ttl.toSeconds()
        );
    }

    @Transactional
    public void deleteVideo(Long lessonId, Long instructorId) {
        Lesson lesson = requireOwnedLesson(lessonId, instructorId);
        LectureVideo video = lesson.getVideo();
        if (video == null) {
            throw ApiException.notFound("Lesson does not have an attached video: " + lessonId);
        }
        String s3Key = video.getS3Key();
        String pendingS3Key = video.getPendingS3Key();
        lesson.detachVideo();
        lessonRepository.saveAndFlush(lesson);
        s3StorageGateway.deleteObjectsAfterCommit(s3Key, pendingS3Key);
    }

    @Transactional(readOnly = true)
    public StorageQuotaResponse getStorageQuota() {
        long maxQuota = properties.aws().s3().totalStorageQuotaBytes();
        long used = lectureVideoRepository.sumFileSizeBytesByStatusIn(QUOTA_COUNTED_STATUSES);
        long remaining = Math.max(0, maxQuota - used);
        long readyCount = lectureVideoRepository.countByUploadStatus(VideoUploadStatus.READY);

        return new StorageQuotaResponse(
                used,
                toMB(used),
                maxQuota,
                toMB(maxQuota),
                remaining,
                toMB(remaining),
                readyCount
        );
    }

    private Lesson requireOwnedLesson(Long lessonId, Long instructorId) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndVideo(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found: " + lessonId));
        User user = userRepository.findById(instructorId)
                .orElseThrow(() -> ApiException.notFound("User not found: " + instructorId));
        if (!user.canManageCourse(lesson.getCourse())) {
            throw ApiException.forbidden("Only the course instructor can manage lecture videos");
        }
        return lesson;
    }

    private String buildVideoKey(Long courseId, Long lessonId, String contentType) {
        String prefix = properties.aws().s3().normalizedPrefix();
        String extension = "video/webm".equals(contentType) ? ".webm" : ".mp4";
        return prefix + "course-" + courseId + "/lesson-" + lessonId + "/" + UUID.randomUUID() + extension;
    }

    private int fetchResumeSecondSafely(Long userId, Long courseId, Long lessonId) {
        try {
            return progressRepository.findByUserAndLesson(userId, courseId, lessonId)
                    .map(LearningProgress::getResumeSecond)
                    .orElse(0);
        } catch (Exception ex) {
            log.warn("Could not read DynamoDB resume position for user={}, lesson={}: {}",
                    userId, lessonId, ex.getMessage());
            return 0;
        }
    }

    private void rejectInvalidUploadedObject(LectureVideo video, boolean isReplacement, String targetKey) {
        if (isReplacement) {
            video.clearPendingReplacement();
        } else {
            video.markFailed();
        }
        lectureVideoRepository.save(video);
        s3StorageGateway.deleteObjectsAfterCommit(targetKey);
    }

    private double toMB(long bytes) {
        return Math.round((bytes / (1024.0 * 1024.0)) * 100.0) / 100.0;
    }
}
