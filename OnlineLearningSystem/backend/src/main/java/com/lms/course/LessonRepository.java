package com.lms.course;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    @Query("SELECT l FROM Lesson l LEFT JOIN FETCH l.video WHERE l.course.id = :courseId ORDER BY l.orderIndex ASC, l.id ASC")
    List<Lesson> findByCourseIdOrderByOrderIndexAsc(@Param("courseId") Long courseId);

    @Query("SELECT l FROM Lesson l JOIN FETCH l.course c JOIN FETCH c.instructor LEFT JOIN FETCH l.video WHERE l.id = :lessonId")
    Optional<Lesson> findByIdWithCourseAndVideo(@Param("lessonId") Long lessonId);

    int countByCourseId(Long courseId);

    @Query("SELECT l.id FROM Lesson l WHERE l.course.id = :courseId")
    List<Long> findIdsByCourseId(@Param("courseId") Long courseId);

    @Query("SELECT l.course.id, l.id FROM Lesson l WHERE l.course.id IN :courseIds")
    List<Object[]> findCourseAndLessonIdsByCourseIds(@Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT l.course.id, COUNT(l.id) FROM Lesson l WHERE l.course.id IN :courseIds GROUP BY l.course.id")
    List<Object[]> countLessonsByCourseIds(@Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT l.course.id, COUNT(l.id) FROM Lesson l JOIN l.video v WHERE l.course.id IN :courseIds AND v.uploadStatus = com.lms.video.VideoUploadStatus.READY GROUP BY l.course.id")
    List<Object[]> countReadyVideosByCourseIds(@Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT COALESCE(MAX(l.orderIndex), 0) FROM Lesson l WHERE l.course.id = :courseId")
    int findMaxOrderIndexByCourseId(@Param("courseId") Long courseId);
}
