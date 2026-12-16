package com.lms.user;

import com.lms.course.Course;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("STUDENT")
public class Student extends User {

    protected Student() {
        super();
    }

    public Student(String fullName, String email, String passwordHash) {
        super(fullName, email, passwordHash);
    }

    @Override
    public UserRole getRole() {
        return UserRole.STUDENT;
    }

    @Override
    public boolean canManageCourse(Course course) {
        return false;
    }
}
