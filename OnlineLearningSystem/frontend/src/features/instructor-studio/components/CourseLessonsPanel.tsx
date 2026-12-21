import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { EmptyState } from '@common/components';
import type { CourseDetailResponse, LessonResponse } from '@common/types';
import { formatDuration } from '@common/utils';
import { LessonEditorCard } from './LessonEditorCard';

interface CourseLessonsPanelProps {
  course: CourseDetailResponse;
  newLessonTitle: string;
  addingLesson: boolean;
  uploadingLessonId: number | null;
  uploadStep: string;
  uploadPercent: number;
  onNewLessonTitleChange: (val: string) => void;
  onAddLesson: (e: FormEvent) => void;
  onSaveTitle: (lesson: LessonResponse, nextTitle: string) => Promise<void>;
  onMove: (index: number, direction: -1 | 1) => void;
  onUploadFile: (lesson: LessonResponse, file: File) => void;
  onPreview: (lessonId: number) => void;
  onRequestDeleteLesson: (lesson: LessonResponse) => void;
  onRequestDeleteVideo: (lesson: LessonResponse) => void;
}

export function CourseLessonsPanel({
  course,
  newLessonTitle,
  addingLesson,
  uploadingLessonId,
  uploadStep,
  uploadPercent,
  onNewLessonTitleChange,
  onAddLesson,
  onSaveTitle,
  onMove,
  onUploadFile,
  onPreview,
  onRequestDeleteLesson,
  onRequestDeleteVideo
}: CourseLessonsPanelProps) {
  return (
    <div className="card card-pad">
      <div className="between" style={{ marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800 }}>
            Chương trình & Video bài giảng ({course.lessons.length})
          </h2>
          <div className="text-xs muted" style={{ marginTop: 3 }}>
            Tổng thời lượng sẵn sàng: {formatDuration(course.totalDurationSec)}
          </div>
        </div>
      </div>

      <form className="row" onSubmit={onAddLesson} style={{ marginBottom: 18 }}>
        <input
          className="input"
          style={{ flex: 1, minWidth: 220 }}
          required
          minLength={2}
          maxLength={200}
          aria-label="Tên bài học mới"
          placeholder="Nhập tiêu đề bài học mới..."
          value={newLessonTitle}
          onChange={(e) => onNewLessonTitleChange(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={addingLesson}>
          <Plus size={16} /> {addingLesson ? 'Đang thêm...' : 'Thêm bài học'}
        </button>
      </form>

      {course.lessons.length === 0 ? (
        <EmptyState
          title="Chưa có bài học"
          description="Chưa có bài học nào. Hãy thêm bài học đầu tiên ở phía trên."
          dashed
        />
      ) : (
        <div className="stack">
          {course.lessons.map((lesson, idx) => (
            <LessonEditorCard
              key={lesson.id}
              lesson={lesson}
              index={idx}
              totalCount={course.lessons.length}
              isUploading={uploadingLessonId === lesson.id}
              anyUploading={uploadingLessonId !== null}
              uploadStep={uploadStep}
              uploadPercent={uploadPercent}
              onSaveTitle={onSaveTitle}
              onMove={onMove}
              onUploadFile={onUploadFile}
              onPreview={onPreview}
              onRequestDeleteLesson={onRequestDeleteLesson}
              onRequestDeleteVideo={onRequestDeleteVideo}
            />
          ))}
        </div>
      )}
    </div>
  );
}
