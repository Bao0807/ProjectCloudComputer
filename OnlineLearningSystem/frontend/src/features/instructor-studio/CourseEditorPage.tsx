import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge, ConfirmModal, EmptyState, LoadingState, PageMeta, VideoModal } from '@common/components';
import { COURSE_STATUS, ROUTES } from '@common/constants';
import { CourseLessonsPanel } from './components/CourseLessonsPanel';
import { CourseMetadataForm } from './components/CourseMetadataForm';
import { useCourseEditor } from './hooks/useCourseEditor';
import { getPublishBlockReason } from './utils/publishRules';

export function CourseEditorPage() {
  const { courseId } = useParams();
  const vm = useCourseEditor(courseId);

  if (vm.loading) return <LoadingState message="Đang tải trình biên tập khóa học..." paddingTop={64} />;
  if (!vm.course) {
    return (
      <div className="container page-section">
        <EmptyState
          title="Không tìm thấy khóa học hoặc không có quyền truy cập"
          action={<Link to={ROUTES.INSTRUCTOR} className="btn btn-primary btn-sm">Về kênh giảng viên</Link>}
        />
      </div>
    );
  }

  const { course } = vm;
  const tone =
    course.status === COURSE_STATUS.PUBLISHED ? 'success' : course.status === COURSE_STATUS.DRAFT ? 'warning' : 'neutral';
  const readyVideoCount = course.lessons.filter((l) => l.hasPlayableVideo).length;
  const publishBlockReason = getPublishBlockReason(course.lessons.length, readyVideoCount);

  return (
    <div className="container page-section">
      <PageMeta title={`Quản lý: ${course.title}`} />
      <div className="between" style={{ marginBottom: 18 }}>
        <div className="row">
          <Link to={ROUTES.INSTRUCTOR} className="btn btn-ghost btn-sm" style={{ paddingLeft: 4 }}>
            <ArrowLeft size={16} /> Kênh giảng viên
          </Link>
          <Badge tone={tone}>{course.status}</Badge>
        </div>

        <div className="row">
          <Link to={ROUTES.courseDetail(course.id)} className="btn btn-outline btn-sm">Xem trang khóa học</Link>
          {course.status !== COURSE_STATUS.PUBLISHED ? (
            <button
              type="button"
              className="btn btn-success btn-sm"
              disabled={Boolean(publishBlockReason)}
              title={publishBlockReason || 'Xuất bản khóa học'}
              onClick={() => vm.handleStatus(COURSE_STATUS.PUBLISHED)}
            >
              Xuất bản (Publish)
            </button>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => vm.handleStatus(COURSE_STATUS.ARCHIVED)}>
              Lưu trữ (Archive)
            </button>
          )}
          {course.status !== COURSE_STATUS.DRAFT && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => vm.handleStatus(COURSE_STATUS.DRAFT)}>
              Về bản nháp
            </button>
          )}
        </div>
      </div>

      {course.status !== COURSE_STATUS.PUBLISHED && publishBlockReason && (
        <div
          role="alert"
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            color: '#92400e',
            borderRadius: 10,
            padding: '10px 14px',
            marginBottom: 16,
            fontSize: '0.88rem'
          }}
        >
          <strong>Chưa đủ điều kiện xuất bản:</strong> {publishBlockReason} ({readyVideoCount}/{course.lessons.length} video READY).
          Bạn vẫn có thể lưu khóa học ở trạng thái <strong>DRAFT</strong>.
        </div>
      )}

      <div className="editor-grid">
        <CourseMetadataForm
          title={vm.title}
          description={vm.description}
          saving={vm.savingCourse}
          quota={vm.quota}
          onTitleChange={vm.setTitle}
          onDescChange={vm.setDescription}
          onSubmit={vm.handleSaveCourse}
          onRequestDeleteCourse={() =>
            vm.setConfirmState({
              type: 'delete-course',
              title: 'Xóa khóa học này?',
              description: `Xóa "${course.title}" sẽ gỡ toàn bộ ${course.lessons.length} bài học và file video S3.`
            })
          }
        />

        <CourseLessonsPanel
          course={course}
          newLessonTitle={vm.newLessonTitle}
          addingLesson={vm.addingLesson}
          uploadingLessonId={vm.uploadingLessonId}
          uploadStep={vm.uploadStep}
          uploadPercent={vm.uploadPercent}
          onNewLessonTitleChange={vm.setNewLessonTitle}
          onAddLesson={vm.handleAddLesson}
          onSaveTitle={vm.handleSaveLessonTitle}
          onMove={vm.handleMoveLesson}
          onUploadFile={vm.handleUploadVideo}
          onPreview={vm.handlePreview}
          onRequestDeleteLesson={(l) =>
            vm.setConfirmState({
              type: 'delete-lesson',
              lessonId: l.id,
              title: 'Xóa bài học?',
              description: `Xóa "${l.title}" và video S3 đi kèm (nếu có).`
            })
          }
          onRequestDeleteVideo={(l) =>
            vm.setConfirmState({
              type: 'delete-video',
              lessonId: l.id,
              title: 'Xóa video bài giảng?',
              description: `Xóa file video trên Amazon S3 của "${l.title}" và giải phóng dung lượng quota.`
            })
          }
        />
      </div>

      <VideoModal video={vm.previewVideo} onClose={() => vm.setPreviewVideo(null)} />
      <ConfirmModal
        open={Boolean(vm.confirmState)}
        title={vm.confirmState?.title || ''}
        description={vm.confirmState?.description || ''}
        confirmLabel="Xác nhận xóa"
        danger
        loading={vm.confirmBusy}
        onConfirm={vm.runConfirmedAction}
        onClose={() => vm.setConfirmState(null)}
      />
    </div>
  );
}
