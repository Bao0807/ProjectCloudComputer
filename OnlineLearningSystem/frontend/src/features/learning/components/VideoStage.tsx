import type { RefObject } from 'react';
import { Clock, Loader2, VideoOff } from 'lucide-react';
import type { PlayUrlResponse } from '@common/types';
import { formatDuration } from '@common/utils';

interface VideoStageProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  videoLoading: boolean;
  playData: PlayUrlResponse | null;
  onLoadedMetadata: () => void;
  onPlay: () => void;
  onPause: () => void;
  onEnded: () => void;
  onError: () => void;
  onRestart: () => void;
}

export function VideoStage({
  videoRef,
  videoLoading,
  playData,
  onLoadedMetadata,
  onPlay,
  onPause,
  onEnded,
  onError,
  onRestart
}: VideoStageProps) {
  return (
    <>
      <div className="video-stage">
        {videoLoading ? (
          <div style={{ textAlign: 'center' }}>
            <Loader2 size={30} className="spin" />
            <div className="text-sm" style={{ marginTop: 8 }}>Đang tạo Presigned URL từ Amazon S3...</div>
          </div>
        ) : playData && playData.playUrl ? (
          <video
            ref={videoRef}
            key={playData.playUrl}
            src={playData.playUrl}
            controls
            preload="metadata"
            onLoadedMetadata={onLoadedMetadata}
            onPlay={onPlay}
            onPause={onPause}
            onEnded={onEnded}
            onError={onError}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <VideoOff size={36} style={{ opacity: 0.7 }} />
            <p style={{ margin: '10px 0 0', fontSize: '0.94rem' }}>
              {playData ? 'Chế độ Mock: chưa có URL video phát trực tiếp.' : 'Bài học này chưa có video bài giảng sẵn sàng.'}
            </p>
          </div>
        )}
      </div>

      {playData && playData.resumeSecond > 0 && (
        <div className="resume-banner">
          <span className="meta-item">
            <Clock size={16} />
            Tự động khôi phục từ mốc <strong>{formatDuration(playData.resumeSecond)}</strong> (DynamoDB).
          </span>
          <button type="button" className="btn btn-outline btn-sm" onClick={onRestart}>
            Xem từ đầu
          </button>
        </div>
      )}
    </>
  );
}
