import { Link } from 'react-router-dom';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, EmptyState, LoadingState } from '@common/components';
import { COURSE_STATUS, ROUTES } from '@common/constants';
import type { CourseStatus, CourseSummaryResponse } from '@common/types';
import { formatDate } from '@common/utils';
import { getPublishBlockReason } from '../utils/publishRules';

interface CourseTableProps {
  courses: CourseSummaryResponse[];
  loading: boolean;
  onCreateClick: () => void;
  onStatusChange: (courseId: number, status: CourseStatus) => void;
  onDeleteClick: (course: CourseSummaryResponse) => void;
}

export function CourseTable({ courses, loading, onCreateClick, onStatusChange, onDeleteClick }: CourseTableProps) {
  if (loading) return <div className="card"><LoadingState message="Đang tải khóa học..." paddingTop={32} /></div>;

  if (courses.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen size={24} />}
        title="Chưa có khóa học nào"
        description="Tạo khóa học đầu tiên để bắt đầu thêm bài học và upload video lên Amazon S3."
        action={
          <button type="button" className="btn btn-primary btn-sm" onClick={onCreateClick}>
            <Plus size={15} /> Tạo khóa học mới
          </button>
        }
      />
    );
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Khóa học</th>
              <th>Trạng thái</th>
              <th>Bài học</th>
              <th>Cập nhật</th>
              <th style={{ textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => {
              const tone =
                course.status === COURSE_STATUS.PUBLISHED
                  ? 'success'
                  : course.status === COURSE_STATUS.DRAFT
                  ? 'warning'
                  : 'neutral';
              const publishBlockReason = getPublishBlockReason(course.lessonCount, course.readyVideoCount);
              return (
                <tr key={course.id}>
                  <td>
                    <Link to={ROUTES.instructorCourse(course.id)} style={{ fontWeight: 700, color: '#0f172a' }}>
                      #{course.id} {course.title}
                    </Link>
                    <div className="text-xs muted" style={{ maxWidth: 380, marginTop: 2 }}>
                      {course.description || 'Chưa có mô tả'}
                    </div>
                  </td>
                  <td><Badge tone={tone}>{course.status}</Badge></td>
                  <td>
                    <div>{course.lessonCount} bài</div>
                    <div
                      className="text-xs"
                      style={{ color: publishBlockReason ? '#b45309' : '#047857', fontWeight: 600 }}
                    >
                      {course.readyVideoCount}/{course.lessonCount} video READY
                    </div>
                  </td>
                  <td className="muted text-sm">{formatDate(course.updatedAt)}</td>
                  <td>
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <Link to={ROUTES.instructorCourse(course.id)} className="btn btn-primary btn-sm">
                        <Pencil size={14} /> Quản lý
                      </Link>
                      {course.status !== COURSE_STATUS.PUBLISHED ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={Boolean(publishBlockReason)}
                          title={publishBlockReason || 'Xuất bản khóa học'}
                          onClick={() => onStatusChange(course.id, COURSE_STATUS.PUBLISHED)}
                        >
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onStatusChange(course.id, COURSE_STATUS.ARCHIVED)}
                        >
                          Archive
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm btn-icon"
                        onClick={() => onDeleteClick(course)}
                        aria-label={`Xóa khóa học ${course.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
