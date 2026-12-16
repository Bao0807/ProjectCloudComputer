package com.lms.user;

import com.lms.course.Course;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("INSTRUCTOR")
public class Instructor extends User {

    protected Instructor() {
        super();
    }

    public Instructor(String fullName, String email, String passwordHash) {
        super(fullName, email, passwordHash);
    }

    @Override
    public UserRole getRole() {
        return UserRole.INSTRUCTOR;
    }

    @Override
    public boolean canManageCourse(Course course) {
        return course != null && course.isOwnedBy(this.getId());
    }
}
