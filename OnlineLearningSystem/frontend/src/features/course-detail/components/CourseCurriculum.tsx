import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, PlayCircle } from 'lucide-react';
import { EmptyState } from '@common/components';
import { ROUTES } from '@common/constants';
import type { CourseDetailResponse, LessonProgressResponse } from '@common/types';
import { formatDuration } from '@common/utils';

interface CourseCurriculumProps {
  course: CourseDetailResponse;
  progressMap: Map<number, LessonProgressResponse>;
  isOwner: boolean;
  isActivelyEnrolled: boolean;
}

export function CourseCurriculum({ course, progressMap, isOwner, isActivelyEnrolled }: CourseCurriculumProps) {
  return (
    <section className="container page-section">
      <div className="section-head">
        <div>
          <h2>Nội dung khóa học</h2>
          <p>
            {course.totalLessons} bài học · Tổng thời lượng video {formatDuration(course.totalDurationSec)}
          </p>
        </div>
      </div>

      <div className="card">
        {course.lessons.length === 0 ? (
          <EmptyState title="Chưa có bài học" description="Khóa học này chưa có bài học nào." dashed />
        ) : (
          course.lessons.map((lesson) => {
            const lp = progressMap.get(lesson.id);
            const canOpen = (isActivelyEnrolled || isOwner) && lesson.hasPlayableVideo;
            return (
              <div key={lesson.id} className="curriculum-row">
                <div className="row-nowrap" style={{ minWidth: 0, flex: 1 }}>
                  <span className={`lesson-index ${lp?.completed ? 'done' : ''}`}>
                    {lp?.completed ? <CheckCircle2 size={16} /> : lesson.orderIndex}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{lesson.title}</div>
                    <div className="row text-xs muted" style={{ marginTop: 2 }}>
                      {lesson.hasPlayableVideo ? (
                        <>
                          <span className="meta-item">
                            <PlayCircle size={13} color="#0369a1" /> Video {formatDuration(lesson.video?.durationSec)}
                          </span>
                          {lp && (
                            <span style={{ color: lp.completed ? '#047857' : '#0369a1', fontWeight: 600 }}>
                              · {lp.completed ? 'Hoàn thành' : `${lp.progressPercent}%`}
                            </span>
                          )}
                        </>
                      ) : (
                        <span>Chưa có video sẵn sàng</span>
                      )}
                    </div>
                  </div>
                </div>

                {canOpen ? (
                  <Link
                    to={isActivelyEnrolled ? ROUTES.learnCourse(course.id, lesson.id) : ROUTES.instructorCourse(course.id)}
                    className="btn btn-outline btn-sm"
                  >
                    {isActivelyEnrolled ? 'Học bài này' : 'Chỉnh sửa'}
                  </Link>
                ) : (
                  <span className="muted" title="Đăng ký khóa học để xem video">
                    <Lock size={16} />
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
