package com.lms.enrollment;

import com.lms.course.Course;
import com.lms.user.Student;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;

@Entity
@Table(
        name = "enrollments",
        uniqueConstraints = @UniqueConstraint(name = "uk_enrollments_student_course", columnNames = {"student_id", "course_id"})
)
public class Enrollment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "enrolled_at", nullable = false)
    private Instant enrolledAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private EnrollmentStatus status = EnrollmentStatus.ACTIVE;

    @Column(name = "completed_at")
    private Instant completedAt;

    protected Enrollment() {
    }

    public Enrollment(Student student, Course course) {
        this.student = student;
        this.course = course;
        this.status = EnrollmentStatus.ACTIVE;
    }

    @PrePersist
    protected void onCreate() {
        if (this.enrolledAt == null) {
            this.enrolledAt = Instant.now();
        }
    }

    public boolean isActive() {
        return this.status == EnrollmentStatus.ACTIVE || this.status == EnrollmentStatus.COMPLETED;
    }

    public double calculateCompletionRate(long completedLessons, int totalLessons) {
        if (totalLessons <= 0) {
            return 0.0;
        }
        double rate = Math.min(100.0, (completedLessons * 100.0) / totalLessons);
        return Math.round(rate * 100.0) / 100.0;
    }

    public void evaluateCompletion(long completedLessons, int totalLessons) {
        if (this.status == EnrollmentStatus.CANCELLED) {
            return;
        }
        if (totalLessons > 0 && completedLessons >= totalLessons) {
            this.status = EnrollmentStatus.COMPLETED;
            if (this.completedAt == null) {
                this.completedAt = Instant.now();
            }
        }
    }

    public void cancel() {
        this.status = EnrollmentStatus.CANCELLED;
    }

    public void reactivate() {
        this.status = EnrollmentStatus.ACTIVE;
        this.enrolledAt = Instant.now();
        this.completedAt = null;
    }

    public Long getId() {
        return id;
    }

    public Student getStudent() {
        return student;
    }

    public Course getCourse() {
        return course;
    }

    public Instant getEnrolledAt() {
        return enrolledAt;
    }

    public EnrollmentStatus getStatus() {
        return status;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
