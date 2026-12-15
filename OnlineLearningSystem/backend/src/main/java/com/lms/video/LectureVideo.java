package com.lms.video;

import com.lms.common.ApiException;
import com.lms.course.Lesson;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Set;

@Entity
@Table(name = "lecture_videos")
public class LectureVideo {

    public static final Set<String> ALLOWED_CONTENT_TYPES = Set.of("video/mp4", "video/webm");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lesson_id", nullable = false, unique = true)
    private Lesson lesson;

    @Column(name = "s3_key", nullable = false, unique = true, length = 512)
    private String s3Key;

    @Column(name = "file_size_bytes", nullable = false)
    private long fileSizeBytes;

    @Column(name = "duration_sec", nullable = false)
    private int durationSec;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "storage_class", nullable = false, length = 20)
    private StorageClass storageClass = StorageClass.STANDARD;

    @Enumerated(EnumType.STRING)
    @Column(name = "upload_status", nullable = false, length = 20)
    private VideoUploadStatus uploadStatus = VideoUploadStatus.PENDING;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt;

    protected LectureVideo() {
    }

    public LectureVideo(Lesson lesson, String s3Key, long fileSizeBytes, String contentType) {
        this.lesson = lesson;
        this.s3Key = s3Key;
        this.fileSizeBytes = fileSizeBytes;
        this.contentType = contentType;
        this.durationSec = 0;
        this.storageClass = StorageClass.STANDARD;
        this.uploadStatus = VideoUploadStatus.PENDING;
    }

    @PrePersist
    protected void onCreate() {
        if (this.uploadedAt == null) {
            this.uploadedAt = Instant.now();
        }
    }

    public void validateMetadata(long maxSingleVideoBytes) {
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw ApiException.badRequest("Unsupported content type. Allowed: " + ALLOWED_CONTENT_TYPES);
        }
        if (fileSizeBytes <= 0) {
            throw ApiException.badRequest("Video file size must be greater than 0");
        }
        if (fileSizeBytes > maxSingleVideoBytes) {
            throw ApiException.payloadTooLarge("Single video exceeds maximum allowed size of "
                    + (maxSingleVideoBytes / (1024 * 1024)) + " MB");
        }
    }

    public void markReady(int durationSec, long verifiedSizeBytes, StorageClass verifiedStorageClass) {
        this.durationSec = Math.max(0, durationSec);
        this.fileSizeBytes = verifiedSizeBytes;
        this.storageClass = verifiedStorageClass != null ? verifiedStorageClass : StorageClass.STANDARD;
        this.uploadStatus = VideoUploadStatus.READY;
        this.uploadedAt = Instant.now();
    }

    public void markFailed() {
        this.uploadStatus = VideoUploadStatus.FAILED;
    }

    public void resetForReplacement(String newS3Key, long newFileSizeBytes, String newContentType) {
        this.s3Key = newS3Key;
        this.fileSizeBytes = newFileSizeBytes;
        this.contentType = newContentType;
        this.durationSec = 0;
        this.storageClass = StorageClass.STANDARD;
        this.uploadStatus = VideoUploadStatus.PENDING;
        this.uploadedAt = Instant.now();
    }

    public void transitionToIA() {
        this.storageClass = StorageClass.STANDARD_IA;
    }

    public boolean isReadyToStream() {
        return this.uploadStatus == VideoUploadStatus.READY;
    }

    public double getFileSizeMB() {
        return Math.round((this.fileSizeBytes / (1024.0 * 1024.0)) * 100.0) / 100.0;
    }

    public Long getId() {
        return id;
    }

    public Lesson getLesson() {
        return lesson;
    }

    public void setLesson(Lesson lesson) {
        this.lesson = lesson;
    }

    public String getS3Key() {
        return s3Key;
    }

    public long getFileSizeBytes() {
        return fileSizeBytes;
    }

    public int getDurationSec() {
        return durationSec;
    }

    public String getContentType() {
        return contentType;
    }

    public StorageClass getStorageClass() {
        return storageClass;
    }

    public VideoUploadStatus getUploadStatus() {
        return uploadStatus;
    }

    public Instant getUploadedAt() {
        return uploadedAt;
    }
}
