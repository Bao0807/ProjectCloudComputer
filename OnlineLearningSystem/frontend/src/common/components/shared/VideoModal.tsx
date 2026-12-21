import { X } from 'lucide-react';
import { useEscapeKey } from '../../hooks';
import type { PlayUrlResponse } from '../../types';
import { formatDuration } from '../../utils';
import { Badge } from '../ui';

interface VideoModalProps {
  video: PlayUrlResponse | null;
  onClose: () => void;
}

export function VideoModal({ video, onClose }: VideoModalProps) {
  useEscapeKey(onClose, Boolean(video));

  if (!video) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem thử video ${video.lessonTitle}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box wide">
        <div className="modal-head">
          <div>
            <h3>{video.lessonTitle}</h3>
            <div className="row text-xs muted" style={{ marginTop: 4 }}>
              <Badge tone="brand">{video.storageClass}</Badge>
              <span>Thời lượng: {formatDuration(video.durationSec)}</span>
              <span>·</span>
              <span>Hiệu lực Presigned URL: {Math.round(video.expiresInSeconds / 60)} phút</span>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ padding: 14, background: '#020617' }}>
          <video
            key={video.playUrl}
            src={video.playUrl}
            controls
            preload="metadata"
            style={{ width: '100%', maxHeight: '65vh', display: 'block', borderRadius: 8 }}
          />
        </div>
      </div>
    </div>
  );
}
