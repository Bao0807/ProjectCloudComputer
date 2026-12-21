import { CheckCircle2, PlayCircle } from 'lucide-react';
import { ProgressBar } from '@common/components';
import { ENROLLMENT_STATUS } from '@common/constants';
import type { CourseDetailResponse, CourseProgressResponse, LessonProgressResponse } from '@common/types';
import { formatDuration } from '@common/utils';

interface PlayerSidebarProps {
  course: CourseDetailResponse;
  progress: CourseProgressResponse;
  progressMap: Map<number, LessonProgressResponse>;
  activeLessonId: number | null;
  onSelectLesson: (lessonId: number) => void;
}

export function PlayerSidebar({ course, progress, progressMap, activeLessonId, onSelectLesson }: PlayerSidebarProps) {
  return (
    <aside className="card player-sidebar">
      <div style={{ padding: '16px 18px', borderBottom: '1px solid #e2e8f0' }}>
        <div className="between" style={{ marginBottom: 8 }}>
          <strong style={{ fontSize: '0.95rem' }}>Nội dung khóa học</strong>
          <strong style={{ fontSize: '0.88rem', color: '#0369a1' }}>{progress.completionRate}%</strong>
        </div>
        <ProgressBar value={progress.completionRate} success={progress.enrollmentStatus === ENROLLMENT_STATUS.COMPLETED} />
        <div className="text-xs muted" style={{ marginTop: 6 }}>
          {progress.completedLessons}/{progress.totalLessons} bài học đã hoàn thành
        </div>
      </div>

      <div className="player-sidebar-list">
        {course.lessons.map((lesson) => {
          const lp = progressMap.get(lesson.id);
          const isActive = lesson.id === activeLessonId;
          return (
            <button
              key={lesson.id}
              type="button"
              className={`player-lesson-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectLesson(lesson.id)}
            >
              <span className={`lesson-index ${lp?.completed ? 'done' : ''}`} style={{ width: 26, height: 26 }}>
                {lp?.completed ? <CheckCircle2 size={14} /> : lesson.orderIndex}
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '0.88rem', fontWeight: isActive ? 700 : 600, color: '#0f172a', lineHeight: 1.3 }}>
                  {lesson.title}
                </div>
                <div className="row text-xs muted" style={{ marginTop: 4, gap: 8 }}>
                  {lesson.hasPlayableVideo ? (
                    <span className="meta-item"><PlayCircle size={12} /> {formatDuration(lesson.video?.durationSec)}</span>
                  ) : (
                    <span>Chưa có video</span>
                  )}
                  {lp && (
                    <span style={{ color: lp.completed ? '#047857' : '#0369a1', fontWeight: 700 }}>
                      {lp.progressPercent}%
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
