import { Link, useParams } from 'react-router-dom';
import { BookOpen, ChevronRight, Clock, UserCheck } from 'lucide-react';
import { Badge, ConfirmModal, EmptyState, LoadingState, PageMeta } from '@common/components';
import { COURSE_STATUS, ENROLLMENT_STATUS, ROUTES } from '@common/constants';
import { formatDuration, getInitials } from '@common/utils';
import { CourseCurriculum } from './components/CourseCurriculum';
import { CourseEnrollCard } from './components/CourseEnrollCard';
import { useCourseDetail } from './hooks/useCourseDetail';

export function CourseDetailPage() {
  const { courseId } = useParams();
  const vm = useCourseDetail(courseId);

  if (vm.loading) return <LoadingState message="Đang tải thông tin khóa học..." paddingTop={64} />;
  if (!vm.course) {
    return (
      <div className="container page-section">
        <EmptyState
          title="Không tìm thấy khóa học"
          description="Khóa học có thể đã bị xóa hoặc chưa được xuất bản."
          action={<Link to={ROUTES.HOME} className="btn btn-primary btn-sm">Quay về danh mục</Link>}
        />
      </div>
    );
  }

  const { course } = vm;
  const statusTone =
    course.status === COURSE_STATUS.PUBLISHED ? 'success' : course.status === COURSE_STATUS.DRAFT ? 'warning' : 'neutral';

  return (
    <div>
      <PageMeta title={course.title} description={course.description || undefined} />
      <section className="course-hero">
        <div className="container course-hero-grid">
          <div>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to={ROUTES.HOME}>Khóa học</Link>
              <ChevronRight size={14} />
              <span style={{ color: '#e2e8f0' }}>{course.title}</span>
            </nav>

            <div className="row" style={{ marginBottom: 12 }}>
              <Badge tone={statusTone}>{course.status}</Badge>
              {vm.isActivelyEnrolled && (
                <Badge tone={vm.enrollment?.status === ENROLLMENT_STATUS.COMPLETED ? 'success' : 'brand'}>
                  <UserCheck size={12} />{' '}
                  {vm.enrollment?.status === ENROLLMENT_STATUS.COMPLETED ? 'Đã hoàn thành' : 'Đang học'}
                </Badge>
              )}
            </div>

            <h1>{course.title}</h1>
            <p className="course-hero-desc">
              {course.description || 'Khóa học video bài giảng trực tuyến trên nền tảng CloudLearn.'}
            </p>

            <div className="row" style={{ color: '#cbd5e1', fontSize: '0.88rem', gap: 18 }}>
              <span className="meta-item">
                <span className="avatar brand" style={{ width: 26, height: 26, fontSize: '0.68rem' }}>
                  {getInitials(course.instructorName)}
                </span>
                Giảng viên: <strong style={{ color: '#fff' }}>{course.instructorName}</strong>
              </span>
              <span className="meta-item"><BookOpen size={15} /> {course.totalLessons} bài học</span>
              <span className="meta-item"><Clock size={15} /> {formatDuration(course.totalDurationSec)}</span>
            </div>
          </div>

          <CourseEnrollCard
            course={course}
            user={vm.user}
            enrollment={vm.enrollment}
            progress={vm.progress}
            isOwner={vm.isOwner}
            isActivelyEnrolled={vm.isActivelyEnrolled}
            actionBusy={vm.actionBusy}
            onEnroll={vm.handleEnroll}
            onRequestCancel={() => vm.setConfirmCancel(true)}
          />
        </div>
      </section>

      <CourseCurriculum
        course={course}
        progressMap={vm.progressMap}
        isOwner={vm.isOwner}
        isActivelyEnrolled={vm.isActivelyEnrolled}
      />

      <ConfirmModal
        open={vm.confirmCancel}
        title="Hủy đăng ký khóa học?"
        description="Bạn sẽ không thể phát video cho đến khi đăng ký lại khóa học này. Tiến độ cũ trên DynamoDB vẫn được lưu giữ."
        confirmLabel="Hủy đăng ký"
        danger
        loading={vm.actionBusy}
        onConfirm={vm.handleCancelEnrollment}
        onClose={() => vm.setConfirmCancel(false)}
      />
    </div>
  );
}
