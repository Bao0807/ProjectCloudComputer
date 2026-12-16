package com.lms.course;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {

    @Query("SELECT c FROM Course c JOIN FETCH c.instructor WHERE c.status = :status ORDER BY c.createdAt DESC")
    List<Course> findAllByStatusWithInstructor(@Param("status") CourseStatus status);

    @Query("SELECT c FROM Course c JOIN FETCH c.instructor WHERE c.instructor.id = :instructorId ORDER BY c.createdAt DESC")
    List<Course> findAllByInstructorIdWithInstructor(@Param("instructorId") Long instructorId);

    @Query("SELECT c FROM Course c JOIN FETCH c.instructor WHERE c.id = :id")
    Optional<Course> findByIdWithInstructor(@Param("id") Long id);
}
