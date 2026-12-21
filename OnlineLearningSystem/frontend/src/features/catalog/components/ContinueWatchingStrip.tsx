import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Play } from 'lucide-react';
import { ProgressBar } from '@common/components';
import { ROUTES } from '@common/constants';
import type { CourseSummaryResponse, LessonProgressResponse } from '@common/types';
import { formatDuration } from '@common/utils';

interface ContinueWatchingStripProps {
  items: LessonProgressResponse[];
  courseById: Map<number, CourseSummaryResponse>;
}

export function ContinueWatchingStrip({ items, courseById }: ContinueWatchingStripProps) {
  if (!items.length) return null;

  return (
    <section style={{ marginBottom: 40 }}>
      <div className="section-head">
        <div>
          <h2>Tiếp tục học</h2>
          <p>Quay lại đúng giây bạn đang xem dở từ lịch sử DynamoDB</p>
        </div>
        <Link to={ROUTES.MY_LEARNING} className="btn btn-outline btn-sm">
          Xem tất cả <ArrowRight size={15} />
        </Link>
      </div>
      <div className="continue-grid">
        {items.map((item) => {
          const course = courseById.get(item.courseId);
          return (
            <Link
              key={`${item.courseId}-${item.lessonId}`}
              to={ROUTES.learnCourse(item.courseId, item.lessonId)}
              className="continue-card"
            >
              <span
                className="kpi-icon"
                style={{
                  width: 44,
                  height: 44,
                  background: item.completed ? '#dcfce7' : '#e0f2fe',
                  color: item.completed ? '#047857' : '#0369a1'
                }}
              >
                {item.completed ? <CheckCircle2 size={20} /> : <Play size={18} />}
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {course ? course.title : `Khóa học #${item.courseId}`}
                </div>
                <div className="text-xs muted">
                  {item.lessonTitle || `Bài #${item.lessonId}`} · {item.progressPercent}% · Resume{' '}
                  {formatDuration(item.resumeSecond)}
                </div>
                <ProgressBar value={item.progressPercent} success={item.completed} height={6} style={{ marginTop: 6 }} />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
