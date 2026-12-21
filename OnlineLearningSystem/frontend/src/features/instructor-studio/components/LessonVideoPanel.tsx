import { useState } from 'react';
import { ExternalLink, Play, UploadCloud } from 'lucide-react';
import { Badge, ProgressBar } from '@common/components';
import { APP_CONFIG, VIDEO_UPLOAD_STATUS } from '@common/constants';
import type { LessonResponse } from '@common/types';
import { formatDuration } from '@common/utils';

interface LessonVideoPanelProps {
  lesson: LessonResponse;
  isUploading: boolean;
  anyUploading: boolean;
  uploadStep: string;
  uploadPercent: number;
  onUploadFile: (lesson: LessonResponse, file: File) => void;
  onPreview: (lessonId: number) => void;
  onRequestDeleteVideo: (lesson: LessonResponse) => void;
}

export function LessonVideoPanel({
  lesson,
  isUploading,
  anyUploading,
  uploadStep,
  uploadPercent,
  onUploadFile,
  onPreview,
  onRequestDeleteVideo
}: LessonVideoPanelProps) {
  const [dragOver, setDragOver] = useState(false);

  return (
    <>
      {lesson.video && (
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '10px 12px',
            marginBottom: 10
          }}
        >
          <div className="between">
            <div className="row">
              <Badge
                tone={
                  lesson.video.uploadStatus === VIDEO_UPLOAD_STATUS.READY
                    ? 'success'
                    : lesson.video.uploadStatus === VIDEO_UPLOAD_STATUS.FAILED
                    ? 'danger'
                    : 'warning'
                }
              >
                {lesson.video.uploadStatus}
              </Badge>
              <Badge tone="brand">{lesson.video.storageClass}</Badge>
              <span className="text-xs muted">
                {lesson.video.fileSizeMB} MB · {formatDuration(lesson.video.durationSec)} · {lesson.video.contentType}
              </span>
            </div>

            <div className="row">
              {lesson.hasPlayableVideo && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onPreview(lesson.id)}>
                  <Play size={13} /> Xem thử
                </button>
              )}
              {APP_CONFIG.S3_BUCKET_BASE_URL && lesson.video.s3Key && (
                <a
                  href={`${APP_CONFIG.S3_BUCKET_BASE_URL}/${lesson.video.s3Key}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                  title="Kiểm tra truy cập trực tiếp bị chặn 403"
                >
                  <ExternalLink size={13} /> Test Private S3
                </a>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: '#b91c1c' }}
                onClick={() => onRequestDeleteVideo(lesson)}
              >
                Xóa video
              </button>
            </div>
          </div>

          {lesson.video.s3Key && <div className="mono muted" style={{ marginTop: 6 }}>S3 Key: {lesson.video.s3Key}</div>}
        </div>
      )}

      <div
        className={`dropzone ${dragOver ? 'dragover' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file && !anyUploading) onUploadFile(lesson, file);
        }}
      >
        <div className="row-nowrap">
          <UploadCloud size={20} color="#0369a1" />
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>
              {lesson.hasPlayableVideo
                ? 'Thay thế video bài giảng (an toàn, giữ video cũ đến khi confirm)'
                : 'Kéo thả hoặc chọn file video (.mp4, .webm — tối đa 100 MB)'}
            </div>
            <div className="text-xs muted">Upload trực tiếp lên Amazon S3 qua Presigned URL</div>
          </div>
        </div>

        <label
          className="btn btn-outline btn-sm"
          style={{ margin: 0, opacity: anyUploading ? 0.5 : 1, pointerEvents: anyUploading ? 'none' : 'auto' }}
        >
          Chọn file
          <input
            type="file"
            accept="video/mp4,video/webm"
            style={{ display: 'none' }}
            disabled={anyUploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadFile(lesson, file);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {isUploading && (
        <div style={{ marginTop: 10 }}>
          <div className="between text-xs muted" style={{ marginBottom: 4 }}>
            <span>{uploadStep}</span>
            <strong>{uploadPercent}%</strong>
          </div>
          <ProgressBar value={uploadPercent} success />
        </div>
      )}
    </>
  );
}
