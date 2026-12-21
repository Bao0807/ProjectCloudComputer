package com.lms.progress;

import software.amazon.awssdk.enhanced.dynamodb.mapper.annotations.DynamoDbBean;
import software.amazon.awssdk.enhanced.dynamodb.mapper.annotations.DynamoDbIgnore;
import software.amazon.awssdk.enhanced.dynamodb.mapper.annotations.DynamoDbPartitionKey;
import software.amazon.awssdk.enhanced.dynamodb.mapper.annotations.DynamoDbSortKey;

import java.time.Instant;

/**
 * DynamoDB item stored in table 'lms-learning-progress-dev'.
 * Partition Key (pk): USER#{userId}
 * Sort Key (sk):      COURSE#{courseId}#LESSON#{lessonId}
 */
@DynamoDbBean
public class LearningProgress {

    public static final double COMPLETION_THRESHOLD_PERCENT = 90.0;

    private String pk;
    private String sk;
    private Long userId;
    private Long courseId;
    private Long lessonId;
    private Integer watchedSeconds;
    private Integer durationSeconds;
    private Double progressPercent;
    private Boolean completed;
    private String updatedAt;

    public LearningProgress() {
    }

    public LearningProgress(Long userId, Long courseId, Long lessonId) {
        this.userId = userId;
        this.courseId = courseId;
        this.lessonId = lessonId;
        this.pk = buildPartitionKey(userId);
        this.sk = buildSortKey(courseId, lessonId);
        this.watchedSeconds = 0;
        this.durationSeconds = 0;
        this.progressPercent = 0.0;
        this.completed = false;
        this.updatedAt = Instant.now().toString();
    }

    public static String buildPartitionKey(Long userId) {
        return "USER#" + userId;
    }

    public static String buildSortKey(Long courseId, Long lessonId) {
        return "COURSE#" + courseId + "#LESSON#" + lessonId;
    }

    public static String buildCourseSortPrefix(Long courseId) {
        return "COURSE#" + courseId + "#";
    }

    public void updatePosition(int watchedSec, int durationSec) {
        int safeDuration = Math.max(0, durationSec);
        int safeWatched = Math.max(0, watchedSec);
        if (safeDuration > 0 && safeWatched > safeDuration) {
            safeWatched = safeDuration;
        }

        this.watchedSeconds = safeWatched;
        this.durationSeconds = safeDuration;

        double currentPct = safeDuration > 0
                ? Math.min(100.0, (safeWatched * 100.0) / safeDuration)
                : 0.0;
        double roundedCurrent = Math.round(currentPct * 100.0) / 100.0;
        // Keep high-water mark so replaying a lesson from the start never drops progressPercent
        double previousBest = this.progressPercent != null ? this.progressPercent : 0.0;
        this.progressPercent = Math.max(previousBest, roundedCurrent);

        boolean alreadyCompleted = Boolean.TRUE.equals(this.completed);
        this.completed = alreadyCompleted || this.progressPercent >= COMPLETION_THRESHOLD_PERCENT;
        this.updatedAt = Instant.now().toString();
    }

    @DynamoDbIgnore
    public int getResumeSecond() {
        if (this.watchedSeconds == null) {
            return 0;
        }
        if (this.durationSeconds != null && this.durationSeconds > 0
                && this.watchedSeconds >= this.durationSeconds - 3) {
            return 0;
        }
        return Math.max(0, this.watchedSeconds);
    }

    @DynamoDbIgnore
    public boolean hasCompleted() {
        return Boolean.TRUE.equals(this.completed);
    }

    @DynamoDbPartitionKey
    public String getPk() {
        return pk;
    }

    public void setPk(String pk) {
        this.pk = pk;
    }

    @DynamoDbSortKey
    public String getSk() {
        return sk;
    }

    public void setSk(String sk) {
        this.sk = sk;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getCourseId() {
        return courseId;
    }

    public void setCourseId(Long courseId) {
        this.courseId = courseId;
    }

    public Long getLessonId() {
        return lessonId;
    }

    public void setLessonId(Long lessonId) {
        this.lessonId = lessonId;
    }

    public Integer getWatchedSeconds() {
        return watchedSeconds;
    }

    public void setWatchedSeconds(Integer watchedSeconds) {
        this.watchedSeconds = watchedSeconds;
    }

    public Integer getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Integer durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public Double getProgressPercent() {
        return progressPercent;
    }

    public void setProgressPercent(Double progressPercent) {
        this.progressPercent = progressPercent;
    }

    public Boolean getCompleted() {
        return completed;
    }

    public void setCompleted(Boolean completed) {
        this.completed = completed;
    }

    public String getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(String updatedAt) {
        this.updatedAt = updatedAt;
    }
}
