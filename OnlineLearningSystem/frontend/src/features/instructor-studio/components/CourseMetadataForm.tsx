import type { FormEvent } from 'react';
import { Save, Trash2 } from 'lucide-react';
import type { StorageQuotaResponse } from '@common/types';
import { QuotaSidebarCard } from './InstructorStats';

interface CourseMetadataFormProps {
  title: string;
  description: string;
  saving: boolean;
  quota: StorageQuotaResponse | null;
  onTitleChange: (val: string) => void;
  onDescChange: (val: string) => void;
  onSubmit: (e: FormEvent) => void;
  onRequestDeleteCourse: () => void;
}

export function CourseMetadataForm({
  title,
  description,
  saving,
  quota,
  onTitleChange,
  onDescChange,
  onSubmit,
  onRequestDeleteCourse
}: CourseMetadataFormProps) {
  return (
    <div className="stack">
      <div className="card card-pad">
        <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 700 }}>Thông tin khóa học</h2>
        <form className="form-grid" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="edit-course-title">Tên khóa học</label>
            <input
              id="edit-course-title"
              className="input"
              required
              minLength={3}
              maxLength={200}
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="edit-course-desc">Mô tả</label>
            <textarea
              id="edit-course-desc"
              className="textarea"
              rows={4}
              maxLength={5000}
              value={description}
              onChange={(e) => onDescChange(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
            <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </form>
      </div>

      {quota && <QuotaSidebarCard quota={quota} />}

      <div className="card card-pad-sm" style={{ borderColor: '#fecaca', background: '#fffafa' }}>
        <strong style={{ color: '#991b1b', fontSize: '0.9rem' }}>Vùng nguy hiểm</strong>
        <p className="text-xs muted" style={{ margin: '4px 0 10px' }}>
          Xóa khóa học sẽ xóa vĩnh viễn toàn bộ bài học và video tương ứng trên Amazon S3.
        </p>
        <button type="button" className="btn btn-danger-outline btn-sm btn-block" onClick={onRequestDeleteCourse}>
          <Trash2 size={14} /> Xóa khóa học
        </button>
      </div>
    </div>
  );
}
