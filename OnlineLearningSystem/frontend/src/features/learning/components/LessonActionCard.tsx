import { ArrowLeft, ArrowRight, CheckCircle2, Save } from 'lucide-react';
import { Badge } from '@common/components';
import { APP_CONFIG } from '@common/constants';
import type { LessonProgressResponse, LessonResponse, PlayUrlResponse } from '@common/types';
import { formatDuration } from '@common/utils';

interface LessonActionCardProps {
  lesson: LessonResponse;
  totalLessons: number;
  progress?: LessonProgressResponse;
  playData: PlayUrlResponse | null;
  saving: boolean;
  lastSyncedAt: string;
  hasPrev: boolean;
  hasNext: boolean;
  onSave: () => void;
  onMockComplete: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function LessonActionCard({
  lesson,
  totalLessons,
  progress,
  playData,
  saving,
  lastSyncedAt,
  hasPrev,
  hasNext,
  onSave,
  onMockComplete,
  onPrev,
  onNext
}: LessonActionCardProps) {
  return (
    <div className="card card-pad" style={{ marginTop: 14 }}>
      <div className="between" style={{ marginBottom: 12 }}>
        <div>
          <div className="text-xs muted" style={{ fontWeight: 600 }}>
            Bài {lesson.orderIndex} / {totalLessons}
          </div>
          <h1 style={{ margin: '2px 0 0', fontSize: '1.28rem', fontWeight: 800 }}>{lesson.title}</h1>
        </div>
        <Badge tone={progress?.completed ? 'success' : 'brand'}>
          {progress?.completed ? `Hoàn thành (${progress.progressPercent}%)` : `${progress?.progressPercent ?? 0}%`}
        </Badge>
      </div>

      <div className="row" style={{ gap: 14, marginBottom: 16 }}>
        {playData && (
          <>
            <Badge tone="navy">{playData.storageClass}</Badge>
            <span className="text-xs muted">Thời lượng: {formatDuration(playData.durationSec)}</span>
            <span className="text-xs muted">Hiệu lực URL: {Math.round(playData.expiresInSeconds / 60)} phút</span>
          </>
        )}
        {lastSyncedAt && (
          <span className="text-xs" style={{ color: '#047857', fontWeight: 600 }}>
            Đã đồng bộ lúc {lastSyncedAt}
          </span>
        )}
      </div>

      <div className="between" style={{ paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
        <div className="row">
          {playData && !APP_CONFIG.USE_MOCK && (
            <button type="button" className="btn btn-outline btn-sm" disabled={saving} onClick={onSave}>
              <Save size={15} /> {saving ? 'Đang lưu...' : 'Lưu tiến độ'}
            </button>
          )}
          {APP_CONFIG.USE_MOCK && lesson.hasPlayableVideo && !progress?.completed && (
            <button type="button" className="btn btn-success btn-sm" disabled={saving} onClick={onMockComplete}>
              <CheckCircle2 size={15} /> Giả lập hoàn thành (Mock)
            </button>
          )}
          {!APP_CONFIG.USE_MOCK && !progress?.completed && (
            <span className="text-xs muted">Tự động hoàn thành khi xem ≥ 90% video</span>
          )}
        </div>

        <div className="row">
          <button type="button" className="btn btn-outline btn-sm" disabled={!hasPrev} onClick={onPrev}>
            <ArrowLeft size={15} /> Bài trước
          </button>
          <button type="button" className="btn btn-primary btn-sm" disabled={!hasNext} onClick={onNext}>
            Bài tiếp <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
