package com.lms.video;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;

public interface LectureVideoRepository extends JpaRepository<LectureVideo, Long> {

    Optional<LectureVideo> findByLessonId(Long lessonId);

    @Query("SELECT COALESCE(SUM(v.fileSizeBytes), 0) FROM LectureVideo v WHERE v.uploadStatus IN :statuses")
    long sumFileSizeBytesByStatusIn(@Param("statuses") Collection<VideoUploadStatus> statuses);

    @Query("SELECT COALESCE(SUM(v.fileSizeBytes), 0) FROM LectureVideo v WHERE v.uploadStatus IN :statuses AND v.lesson.id <> :excludeLessonId")
    long sumFileSizeBytesByStatusInExcludingLesson(
            @Param("statuses") Collection<VideoUploadStatus> statuses,
            @Param("excludeLessonId") Long excludeLessonId
    );

    long countByUploadStatus(VideoUploadStatus status);
}
