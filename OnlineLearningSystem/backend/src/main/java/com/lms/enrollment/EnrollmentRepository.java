package com.lms.enrollment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    Optional<Enrollment> findByStudentIdAndCourseId(Long studentId, Long courseId);

    boolean existsByStudentIdAndCourseIdAndStatusIn(
            Long studentId,
            Long courseId,
            Collection<EnrollmentStatus> statuses
    );

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.course c JOIN FETCH c.instructor WHERE e.student.id = :studentId ORDER BY e.enrolledAt DESC")
    List<Enrollment> findAllByStudentIdWithCourse(@Param("studentId") Long studentId);
}
