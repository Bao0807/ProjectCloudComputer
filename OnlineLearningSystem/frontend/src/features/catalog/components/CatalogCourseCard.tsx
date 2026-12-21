import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, UserCheck } from 'lucide-react';
import { Badge, CourseThumbnail } from '@common/components';
import { ENROLLMENT_STATUS, ROUTES } from '@common/constants';
import type { CourseSummaryResponse, EnrollmentResponse } from '@common/types';
import { getInitials } from '@common/utils';

interface CatalogCourseCardProps {
  course: CourseSummaryResponse;
  enrollment?: EnrollmentResponse;
  isOwner: boolean;
}

export function CatalogCourseCard({ course, enrollment, isOwner }: CatalogCourseCardProps) {
  const isCompleted = enrollment?.status === ENROLLMENT_STATUS.COMPLETED;

  return (
    <article className="course-card">
      <Link to={ROUTES.courseDetail(course.id)}>
        <CourseThumbnail
          courseId={course.id}
          title={course.title}
          badge={
            enrollment ? (
              <Badge tone={isCompleted ? 'success' : 'navy'}>
                {isCompleted ? (
                  <>
                    <CheckCircle2 size={12} /> Hoàn thành
                  </>
                ) : (
                  `${enrollment.completionRate}%`
                )}
              </Badge>
            ) : isOwner ? (
              <Badge tone="brand">Khóa của bạn</Badge>
            ) : null
          }
        />
      </Link>
      <div className="course-card-body">
        <Link to={ROUTES.courseDetail(course.id)}>
          <h3 className="course-title">{course.title}</h3>
        </Link>
        <p className="course-desc">
          {course.description || 'Khóa học video bài giảng trực tuyến trên nền tảng CloudLearn.'}
        </p>

        <div className="course-meta">
          <span className="meta-item">
            <span className="avatar" style={{ width: 22, height: 22, fontSize: '0.64rem' }}>
              {getInitials(course.instructorName)}
            </span>
            {course.instructorName}
          </span>
          <span className="meta-item">
            <BookOpen size={14} /> {course.lessonCount} bài học
          </span>
        </div>

        <div className="course-card-footer">
          {enrollment ? (
            <>
              <span className="meta-item text-xs" style={{ color: '#047857', fontWeight: 700 }}>
                <UserCheck size={14} /> Đã đăng ký
              </span>
              <Link to={ROUTES.learnCourse(course.id)} className="btn btn-primary btn-sm">
                Vào học <ArrowRight size={14} />
              </Link>
            </>
          ) : isOwner ? (
            <>
              <span className="text-xs muted">Giảng viên</span>
              <Link to={ROUTES.instructorCourse(course.id)} className="btn btn-outline btn-sm">
                Quản lý
              </Link>
            </>
          ) : (
            <>
              <span className="text-xs" style={{ color: '#047857', fontWeight: 700 }}>
                <GraduationCap size={14} style={{ verticalAlign: 'middle' }} /> Miễn phí
              </span>
              <Link to={ROUTES.courseDetail(course.id)} className="btn btn-outline btn-sm">
                Xem chi tiết
              </Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
