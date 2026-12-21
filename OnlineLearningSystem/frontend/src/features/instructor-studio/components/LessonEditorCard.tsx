import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Trash2, X } from 'lucide-react';
import type { LessonResponse } from '@common/types';
import { LessonVideoPanel } from './LessonVideoPanel';

interface LessonEditorCardProps {
  lesson: LessonResponse;
  index: number;
  totalCount: number;
  isUploading: boolean;
  anyUploading: boolean;
  uploadStep: string;
  uploadPercent: number;
  onSaveTitle: (lesson: LessonResponse, nextTitle: string) => Promise<void>;
  onMove: (index: number, direction: -1 | 1) => void;
  onUploadFile: (lesson: LessonResponse, file: File) => void;
  onPreview: (lessonId: number) => void;
  onRequestDeleteLesson: (lesson: LessonResponse) => void;
  onRequestDeleteVideo: (lesson: LessonResponse) => void;
}

export function LessonEditorCard({
  lesson,
  index,
  totalCount,
  isUploading,
  anyUploading,
  uploadStep,
  uploadPercent,
  onSaveTitle,
  onMove,
  onUploadFile,
  onPreview,
  onRequestDeleteLesson,
  onRequestDeleteVideo
}: LessonEditorCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(lesson.title);

  async function handleSave() {
    await onSaveTitle(lesson, draftTitle);
    setEditing(false);
  }

  return (
    <div className="lesson-editor-card">
      <div className="between" style={{ marginBottom: 10 }}>
        {editing ? (
          <div className="row" style={{ flex: 1 }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 180 }}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              aria-label="Đổi tên bài học"
            />
            <button type="button" className="btn btn-success btn-sm" onClick={handleSave}>
              <Check size={14} /> Lưu
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-icon"
              onClick={() => setEditing(false)}
              aria-label="Hủy sửa tên"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="row-nowrap" style={{ minWidth: 0, flex: 1 }}>
            <span className="lesson-index">{lesson.orderIndex}</span>
            <strong style={{ fontSize: '0.96rem' }}>{lesson.title}</strong>
          </div>
        )}

        {!editing && (
          <div className="row">
            <button
              type="button"
              className="btn btn-outline btn-sm btn-icon"
              disabled={index === 0}
              onClick={() => onMove(index, -1)}
              aria-label="Di chuyển bài học lên"
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm btn-icon"
              disabled={index === totalCount - 1}
              onClick={() => onMove(index, 1)}
              aria-label="Di chuyển bài học xuống"
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm btn-icon"
              onClick={() => {
                setDraftTitle(lesson.title);
                setEditing(true);
              }}
              aria-label="Đổi tên bài học"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="btn btn-danger-outline btn-sm btn-icon"
              onClick={() => onRequestDeleteLesson(lesson)}
              aria-label="Xóa bài học"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      <LessonVideoPanel
        lesson={lesson}
        isUploading={isUploading}
        anyUploading={anyUploading}
        uploadStep={uploadStep}
        uploadPercent={uploadPercent}
        onUploadFile={onUploadFile}
        onPreview={onPreview}
        onRequestDeleteVideo={onRequestDeleteVideo}
      />
    </div>
  );
}
