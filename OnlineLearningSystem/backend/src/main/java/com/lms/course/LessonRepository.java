package com.lms.course;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    @Query("SELECT l FROM Lesson l LEFT JOIN FETCH l.video WHERE l.course.id = :courseId ORDER BY l.orderIndex ASC, l.id ASC")
    List<Lesson> findByCourseIdOrderByOrderIndexAsc(@Param("courseId") Long courseId);

    @Query("SELECT l FROM Lesson l JOIN FETCH l.course c JOIN FETCH c.instructor LEFT JOIN FETCH l.video WHERE l.id = :lessonId")
    Optional<Lesson> findByIdWithCourseAndVideo(@Param("lessonId") Long lessonId);

    int countByCourseId(Long courseId);

    @Query("SELECT COALESCE(MAX(l.orderIndex), 0) FROM Lesson l WHERE l.course.id = :courseId")
    int findMaxOrderIndexByCourseId(@Param("courseId") Long courseId);
}
