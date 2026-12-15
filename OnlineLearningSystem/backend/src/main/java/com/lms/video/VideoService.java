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
        String normalizedContentType = request.contentType().trim().toLowerCase();

        long maxSingleBytes = properties.aws().s3().maxVideoSizeBytes();
        long maxTotalQuotaBytes = properties.aws().s3().totalStorageQuotaBytes();

        String s3Key = buildVideoKey(lesson.getCourse().getId(), lesson.getId(), normalizedContentType);
        LectureVideo candidate = new LectureVideo(lesson, s3Key, request.fileSizeBytes(), normalizedContentType);
        candidate.validateMetadata(maxSingleBytes);

        long usedByOthers = lectureVideoRepository.sumFileSizeBytesByStatusInExcludingLesson(
                QUOTA_COUNTED_STATUSES, lessonId
        );
        if (usedByOthers + request.fileSizeBytes() > maxTotalQuotaBytes) {
            throw ApiException.payloadTooLarge(String.format(
                    "Storage quota exceeded (max %.2f MB). Currently used: %.2f MB, remaining: %.2f MB",
                    toMB(maxTotalQuotaBytes),
                    toMB(usedByOthers),
                    toMB(Math.max(0, maxTotalQuotaBytes - usedByOthers))
            ));
        }

        LectureVideo existing = lesson.getVideo();
        if (existing != null) {
            String previousKey = existing.getS3Key();
            existing.resetForReplacement(s3Key, request.fileSizeBytes(), normalizedContentType);
            lectureVideoRepository.save(existing);
            s3StorageGateway.deleteObjectQuietly(previousKey);
        } else {
            lesson.attachVideo(candidate);
            lectureVideoRepository.save(candidate);
        }

        Duration ttl = Duration.ofMinutes(properties.aws().s3().uploadUrlExpirationMinutes());
        String uploadUrl = s3StorageGateway.generatePresignedUploadUrl(s3Key, normalizedContentType, ttl);
        long remainingAfter = Math.max(0, maxTotalQuotaBytes - (usedByOthers + request.fileSizeBytes()));

        log.info("Issued S3 presigned upload URL for lessonId={}, s3Key={}, declaredBytes={}",
                lessonId, s3Key, request.fileSizeBytes());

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

    @Transactional
    public VideoMetadataResponse confirmUpload(Long lessonId, Long instructorId, ConfirmUploadRequest request) {
        Lesson lesson = requireOwnedLesson(lessonId, instructorId);
        LectureVideo video = lectureVideoRepository.findByLessonId(lessonId)
                .orElseThrow(() -> ApiException.notFound("No pending video upload found for lesson: " + lessonId));

        HeadObjectResponse head = s3StorageGateway.headObject(video.getS3Key())
                .orElseThrow(() -> {
                    video.markFailed();
                    lectureVideoRepository.save(video);
                    return ApiException.badRequest("Video object not found in S3. Upload the file to uploadUrl before confirming.");
                });

        long actualSizeBytes = head.contentLength() != null ? head.contentLength() : video.getFileSizeBytes();
        long maxSingleBytes = properties.aws().s3().maxVideoSizeBytes();
        long maxTotalQuotaBytes = properties.aws().s3().totalStorageQuotaBytes();
        long usedByOthers = lectureVideoRepository.sumFileSizeBytesByStatusInExcludingLesson(
                QUOTA_COUNTED_STATUSES, lessonId
        );

        if (actualSizeBytes <= 0 || actualSizeBytes > maxSingleBytes || (usedByOthers + actualSizeBytes) > maxTotalQuotaBytes) {
            s3StorageGateway.deleteObjectQuietly(video.getS3Key());
            video.markFailed();
            lectureVideoRepository.save(video);
            throw ApiException.payloadTooLarge("Uploaded S3 object exceeds allowed size or 500 MB storage quota and has been removed");
        }

        StorageClass storageClass = "STANDARD_IA".equalsIgnoreCase(head.storageClassAsString())
                ? StorageClass.STANDARD_IA
                : StorageClass.STANDARD;

        video.markReady(request.durationSec(), actualSizeBytes, storageClass);
        LectureVideo saved = lectureVideoRepository.save(video);

        log.info("Confirmed S3 lecture video for lessonId={}, s3Key={}, actualBytes={}, durationSec={}",
                lessonId, saved.getS3Key(), actualSizeBytes, saved.getDurationSec());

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
        lesson.detachVideo();
        lessonRepository.saveAndFlush(lesson);
        s3StorageGateway.deleteObjectQuietly(s3Key);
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

    private double toMB(long bytes) {
        return Math.round((bytes / (1024.0 * 1024.0)) * 100.0) / 100.0;
    }
}
