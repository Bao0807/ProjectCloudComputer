import type { FormEvent } from 'react';
import { Modal } from '@common/components';

interface CreateCourseModalProps {
  open: boolean;
  title: string;
  description: string;
  creating: boolean;
  onTitleChange: (val: string) => void;
  onDescChange: (val: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function CreateCourseModal({
  open,
  title,
  description,
  creating,
  onTitleChange,
  onDescChange,
  onSubmit,
  onClose
}: CreateCourseModalProps) {
  return (
    <Modal open={open} title="Tạo khóa học mới" disableClose={creating} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className="modal-body form-grid">
          <div className="field">
            <label htmlFor="new-course-title">Tên khóa học</label>
            <input
              id="new-course-title"
              className="input"
              required
              minLength={3}
              maxLength={200}
              placeholder="VD: AWS Cloud Computing Fundamentals"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="new-course-desc">Mô tả khóa học</label>
            <textarea
              id="new-course-desc"
              className="textarea"
              rows={3}
              maxLength={5000}
              placeholder="Tóm tắt nội dung và mục tiêu khóa học..."
              value={description}
              onChange={(e) => onDescChange(e.target.value)}
            />
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} disabled={creating}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>
            {creating ? 'Đang tạo...' : 'Tạo khóa học (DRAFT)'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
