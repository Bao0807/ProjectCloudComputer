import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { Badge, CourseThumbnail, ProgressBar } from '@common/components';
import { ENROLLMENT_STATUS, ROUTES } from '@common/constants';
import type { EnrollmentResponse } from '@common/types';
import { formatDate } from '@common/utils';

interface EnrollmentCardProps {
  enrollment: EnrollmentResponse;
  busy: boolean;
  onRequestCancel: (enr: EnrollmentResponse) => void;
  onReactivate: (courseId: number) => void;
}

export function EnrollmentCard({ enrollment: enr, busy, onRequestCancel, onReactivate }: EnrollmentCardProps) {
  const isCompleted = enr.status === ENROLLMENT_STATUS.COMPLETED;
  const isCancelled = enr.status === ENROLLMENT_STATUS.CANCELLED;

  return (
    <article className="course-card">
      <CourseThumbnail
        courseId={enr.courseId}
        title={enr.courseTitle}
        badge={
          <Badge tone={isCompleted ? 'success' : isCancelled ? 'danger' : 'navy'}>
            {isCompleted ? 'Hoàn thành' : isCancelled ? 'Đã hủy' : 'Đang học'}
          </Badge>
        }
      />
      <div className="course-card-body">
        <h3 className="course-title">{enr.courseTitle}</h3>
        <div className="text-xs muted">
          GV: {enr.instructorName} · Đăng ký {formatDate(enr.enrolledAt)}
        </div>

        <div style={{ marginTop: 4 }}>
          <div className="between text-xs" style={{ marginBottom: 5 }}>
            <span className="muted">
              {enr.completedLessons}/{enr.totalLessons} bài học
            </span>
            <strong style={{ color: isCompleted ? '#047857' : '#0369a1' }}>{enr.completionRate}%</strong>
          </div>
          <ProgressBar value={enr.completionRate} success={isCompleted} />
        </div>

        <div className="course-card-footer" style={{ marginTop: 'auto' }}>
          {isCancelled ? (
            <button
              type="button"
              className="btn btn-primary btn-sm btn-block"
              disabled={busy}
              onClick={() => onReactivate(enr.courseId)}
            >
              <RotateCcw size={14} /> Đăng ký lại
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: '#b91c1c' }}
                onClick={() => onRequestCancel(enr)}
              >
                Hủy
              </button>
              <Link to={ROUTES.learnCourse(enr.courseId)} className="btn btn-primary btn-sm">
                {isCompleted ? 'Xem lại' : 'Tiếp tục học'} <ArrowRight size={14} />
              </Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
