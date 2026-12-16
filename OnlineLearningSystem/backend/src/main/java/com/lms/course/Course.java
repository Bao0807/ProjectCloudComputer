package com.lms.course;

import com.lms.user.Instructor;
import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Entity
@Table(name = "courses")
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "instructor_id", nullable = false)
    private Instructor instructor;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private CourseStatus status = CourseStatus.DRAFT;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("orderIndex ASC, id ASC")
    private List<Lesson> lessons = new ArrayList<>();

    protected Course() {
    }

    public Course(Instructor instructor, String title, String description) {
        this.instructor = instructor;
        this.title = title;
        this.description = description;
        this.status = CourseStatus.DRAFT;
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public void updateDetails(String title, String description) {
        this.title = title;
        this.description = description;
        this.updatedAt = Instant.now();
    }

    public void publish() {
        this.status = CourseStatus.PUBLISHED;
        this.updatedAt = Instant.now();
    }

    public void archive() {
        this.status = CourseStatus.ARCHIVED;
        this.updatedAt = Instant.now();
    }

    public void revertToDraft() {
        this.status = CourseStatus.DRAFT;
        this.updatedAt = Instant.now();
    }

    public boolean isOwnedBy(Long instructorId) {
        return instructorId != null
                && this.instructor != null
                && Objects.equals(this.instructor.getId(), instructorId);
    }

    public int getTotalDurationSec() {
        return lessons.stream()
                .filter(l -> l.getVideo() != null && l.getVideo().isReadyToStream())
                .mapToInt(l -> l.getVideo().getDurationSec())
                .sum();
    }

    public long getTotalStorageBytes() {
        return lessons.stream()
                .filter(l -> l.getVideo() != null)
                .mapToLong(l -> l.getVideo().getFileSizeBytes())
                .sum();
    }

    public Long getId() {
        return id;
    }

    public Instructor getInstructor() {
        return instructor;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public CourseStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public List<Lesson> getLessons() {
        return lessons;
    }
}
