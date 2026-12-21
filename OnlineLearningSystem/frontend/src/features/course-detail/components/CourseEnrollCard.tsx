import { Link } from 'react-router-dom';
import { ArrowRight, PlayCircle, Settings2 } from 'lucide-react';
import { Badge, CourseThumbnail, ProgressBar } from '@common/components';
import { COURSE_STATUS, ENROLLMENT_STATUS, ROUTES, USER_ROLE } from '@common/constants';
import type { CourseDetailResponse, CourseProgressResponse, EnrollmentResponse, UserResponse } from '@common/types';
import { formatDate } from '@common/utils';

interface CourseEnrollCardProps {
  course: CourseDetailResponse;
  user: UserResponse | null;
  enrollment: EnrollmentResponse | null;
  progress: CourseProgressResponse | null;
  isOwner: boolean;
  isActivelyEnrolled: boolean;
  actionBusy: boolean;
  onEnroll: () => void;
  onRequestCancel: () => void;
}

export function CourseEnrollCard({
  course,
  user,
  enrollment,
  progress,
  isOwner,
  isActivelyEnrolled,
  actionBusy,
  onEnroll,
  onRequestCancel
}: CourseEnrollCardProps) {
  const isCompleted = enrollment?.status === ENROLLMENT_STATUS.COMPLETED;

  return (
    <aside className="enroll-card">
      <div style={{ borderRadius: 10, overflow: 'hidden', marginBottom: 16 }}>
        <CourseThumbnail courseId={course.id} title={course.title} />
      </div>

      {isOwner ? (
        <div className="stack-sm">
          <p className="muted" style={{ margin: 0 }}>Bạn là giảng viên phụ trách khóa học này.</p>
          <Link to={ROUTES.instructorCourse(course.id)} className="btn btn-primary btn-block">
            <Settings2 size={16} /> Quản lý nội dung & Video
          </Link>
        </div>
      ) : isActivelyEnrolled ? (
        <div className="stack">
          <div>
            <div className="between text-sm" style={{ marginBottom: 6 }}>
              <strong>Tiến độ học tập</strong>
              <strong style={{ color: '#0369a1' }}>{progress?.completionRate ?? 0}%</strong>
            </div>
            <ProgressBar value={progress?.completionRate ?? 0} success={isCompleted} large />
            <div className="text-xs muted" style={{ marginTop: 6 }}>
              Đã hoàn thành {progress?.completedLessons ?? 0}/{course.totalLessons} bài học
            </div>
          </div>
          <Link to={ROUTES.learnCourse(course.id)} className="btn btn-primary btn-lg btn-block">
            <PlayCircle size={18} /> {isCompleted ? 'Xem lại khóa học' : 'Vào học ngay'}
          </Link>
          <button type="button" className="btn btn-danger-outline btn-sm btn-block" onClick={onRequestCancel}>
            Hủy đăng ký khóa học
          </button>
        </div>
      ) : user?.role === USER_ROLE.INSTRUCTOR ? (
        <p className="muted" style={{ margin: 0 }}>
          Tài khoản Giảng viên chỉ có thể đăng ký học bằng tài khoản Học viên.
        </p>
      ) : (
        <div className="stack">
          <div className="between">
            <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a' }}>Miễn phí</span>
            <Badge tone="success">Truy cập ngay</Badge>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            disabled={actionBusy || course.status !== COURSE_STATUS.PUBLISHED}
            onClick={onEnroll}
          >
            {actionBusy
              ? 'Đang đăng ký...'
              : !user
              ? 'Đăng nhập để đăng ký'
              : enrollment?.status === ENROLLMENT_STATUS.CANCELLED
              ? 'Đăng ký lại khóa học'
              : 'Đăng ký khóa học'}
            {!actionBusy && <ArrowRight size={17} />}
          </button>
          <p className="text-xs muted" style={{ margin: 0, textAlign: 'center' }}>
            Cập nhật lần cuối: {formatDate(course.updatedAt)}
          </p>
        </div>
      )}
    </aside>
  );
}
