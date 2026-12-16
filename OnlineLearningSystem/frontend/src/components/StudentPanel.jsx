import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api.js';

export default function StudentPanel({ onNotify }) {
  const [catalog, setCatalog] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [activeCourse, setActiveCourse] = useState(null);
  const [courseProgress, setCourseProgress] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [playData, setPlayData] = useState(null);
  const [lastHeartbeat, setLastHeartbeat] = useState(null);

  const videoRef = useRef(null);
  const timerRef = useRef(null);

  async function loadDashboard() {
    try {
      const [catRes, enrRes] = await Promise.all([
        apiRequest('/api/v1/courses'),
        apiRequest('/api/v1/enrollments/my')
      ]);
      setCatalog(catRes.data || []);
      setEnrollments(enrRes.data || []);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  useEffect(() => {
    loadDashboard();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  async function handleEnroll(courseId) {
    try {
      await apiRequest(`/api/v1/courses/${courseId}/enroll`, { method: 'POST' });
      onNotify('success', `Đã đăng ký khóa học #${courseId}`);
      await loadDashboard();
    } catch (err) {
      onNotify('error', `HTTP ${err.status || ''}: ${err.message}`);
    }
  }

  async function handleTestRbac() {
    try {
      await apiRequest('/api/v1/courses', {
        method: 'POST',
        body: JSON.stringify({ title: 'Unauthorized Test', description: 'Student cannot create course' })
      });
    } catch (err) {
      onNotify('info', `Test RBAC OK -> Backend chặn STUDENT với HTTP ${err.status}: ${err.message}`);
    }
  }

  async function openCoursePlayer(courseId) {
    try {
      if (timerRef.current) clearInterval(timerRef.current);
      setActiveLesson(null);
      setPlayData(null);
      const [detailRes, progRes] = await Promise.all([
        apiRequest(`/api/v1/courses/${courseId}`),
        apiRequest(`/api/v1/courses/${courseId}/progress`)
      ]);
      setActiveCourse(detailRes.data);
      setCourseProgress(progRes.data);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function playLesson(lesson) {
    try {
      if (timerRef.current) clearInterval(timerRef.current);
      setActiveLesson(lesson);
      const res = await apiRequest(`/api/v1/lessons/${lesson.id}/video/play-url`);
      setPlayData(res.data);

      timerRef.current = setInterval(() => {
        const el = videoRef.current;
        if (el && !el.paused && !el.ended) {
          sendHeartbeat(lesson.id, Math.floor(el.currentTime || 0), Math.floor(el.duration || res.data.durationSec || 0));
        }
      }, 10000);
    } catch (err) {
      setPlayData(null);
      onNotify('error', err.message);
    }
  }

  async function sendHeartbeat(lessonId, watchedSeconds, durationSeconds) {
    try {
      const safeDuration = durationSeconds > 0 ? durationSeconds : 100;
      const res = await apiRequest(`/api/v1/progress/lessons/${lessonId}`, {
        method: 'PUT',
        body: JSON.stringify({ watchedSeconds, durationSeconds: safeDuration })
      });
      setLastHeartbeat(res.data);
      if (activeCourse) {
        const [progRes, enrRes] = await Promise.all([
          apiRequest(`/api/v1/courses/${activeCourse.id}/progress`),
          apiRequest('/api/v1/enrollments/my')
        ]);
        setCourseProgress(progRes.data);
        setEnrollments(enrRes.data || []);
      }
      onNotify(
        'success',
        `Đã lưu DynamoDB (${res.data.pk} | ${res.data.sk}): ${res.data.progressPercent}%${res.data.completed ? ' — COMPLETED' : ''}`
      );
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  function handleSaveCurrentTime() {
    if (!activeLesson) return;
    const el = videoRef.current;
    const watched = Math.floor(el?.currentTime || 0);
    const duration = Math.floor(el?.duration || playData?.durationSec || 600);
    sendHeartbeat(activeLesson.id, watched, duration);
  }

  function handleMarkAlmostDone(lesson) {
    const duration = lesson.video?.durationSec > 0 ? lesson.video.durationSec : 600;
    const watched = Math.ceil(duration * 0.95);
    sendHeartbeat(lesson.id, watched, duration);
  }

  const progressMap = new Map(
    (courseProgress?.lessons || []).map((lp) => [lp.lessonId, lp])
  );

  return (
    <div>
      <div className="card between">
        <div>
          <strong>Khu vực Học viên (STUDENT)</strong>
          <div className="muted">Đăng ký khóa học trên RDS, phát video trực tiếp từ S3 (206 Partial Content) và lưu tiến độ lên DynamoDB.</div>
        </div>
        <button type="button" className="outline sm" onClick={handleTestRbac}>
          Test RBAC (Thử tạo khóa -&gt; 403)
        </button>
      </div>

      <div className="grid-2">
        <div>
          <div className="card">
            <h2>Khóa học của tôi ({enrollments.length})</h2>
            <div className="stack">
              {enrollments.length === 0 && <div className="muted">Bạn chưa đăng ký khóa học nào.</div>}
              {enrollments.map((enr) => (
                <div
                  key={enr.id}
                  className={`item-box ${activeCourse?.id === enr.courseId ? 'active' : ''}`}
                >
                  <div className="between">
                    <strong>#{enr.courseId} {enr.courseTitle}</strong>
                    <span className={`badge ${enr.status === 'COMPLETED' ? 'green' : 'blue'}`}>
                      {enr.status}
                    </span>
                  </div>
                  <div className="muted" style={{ margin: '4px 0 6px' }}>
                    GV: {enr.instructorName} · Hoàn thành {enr.completedLessons}/{enr.totalLessons} bài ({enr.completionRate}%)
                  </div>
                  <div className="progress-track" style={{ marginBottom: 8 }}>
                    <div
                      className={`progress-fill ${enr.status === 'COMPLETED' ? 'green' : ''}`}
                      style={{ width: `${enr.completionRate}%` }}
                    />
                  </div>
                  <button type="button" className="sm" onClick={() => openCoursePlayer(enr.courseId)}>
                    Vào học & Xem video
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Khóa học đang mở ({catalog.length})</h2>
            <div className="stack">
              {catalog.length === 0 && <div className="muted">Chưa có khóa học PUBLISHED nào.</div>}
              {catalog.map((c) => (
                <div key={c.id} className="item-box">
                  <div className="between">
                    <strong>#{c.id} {c.title}</strong>
                    <span className="badge green">{c.status}</span>
                  </div>
                  <div className="muted" style={{ margin: '4px 0 8px' }}>
                    GV: {c.instructorName} · {c.lessonCount} bài học
                  </div>
                  <button type="button" className="sm success" onClick={() => handleEnroll(c.id)}>
                    Đăng ký khóa học (Enroll)
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          {!activeCourse ? (
            <div className="muted">Chọn một khóa học đã đăng ký bên trái để phát video từ S3 và ghi nhận tiến độ DynamoDB.</div>
          ) : (
            <div>
              <div className="between" style={{ marginBottom: 10 }}>
                <div>
                  <h2 style={{ marginBottom: 2 }}>{activeCourse.title}</h2>
                  <div className="muted">
                    Tiến độ khóa học: <strong>{courseProgress?.completionRate ?? 0}%</strong>{' '}
                    ({courseProgress?.completedLessons ?? 0}/{courseProgress?.totalLessons ?? 0} bài)
                  </div>
                </div>
                <span className={`badge ${courseProgress?.enrollmentStatus === 'COMPLETED' ? 'green' : 'blue'}`}>
                  {courseProgress?.enrollmentStatus}
                </span>
              </div>

              <div className="stack" style={{ marginBottom: 14 }}>
                {activeCourse.lessons.map((lesson) => {
                  const lp = progressMap.get(lesson.id);
                  return (
                    <div
                      key={lesson.id}
                      className={`item-box ${activeLesson?.id === lesson.id ? 'active' : ''}`}
                    >
                      <div className="between">
                        <strong>Bài {lesson.orderIndex}: {lesson.title}</strong>
                        {lp?.completed ? (
                          <span className="badge green">Hoàn thành ({lp.progressPercent}%)</span>
                        ) : (
                          <span className="badge">{lp ? `${lp.progressPercent}%` : '0%'}</span>
                        )}
                      </div>
                      <div className="row" style={{ marginTop: 8 }}>
                        <button
                          type="button"
                          className="sm"
                          disabled={!lesson.hasPlayableVideo}
                          onClick={() => playLesson(lesson)}
                        >
                          {lesson.hasPlayableVideo ? 'Phát video (S3 Presigned GET)' : 'Chưa có video READY'}
                        </button>
                        <button
                          type="button"
                          className="sm outline"
                          onClick={() => handleMarkAlmostDone(lesson)}
                        >
                          Gửi Heartbeat 95% (Test DynamoDB)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {playData && (
                <div>
                  <h3>Đang phát: {playData.lessonTitle}</h3>
                  <video
                    ref={videoRef}
                    key={playData.playUrl}
                    src={playData.playUrl}
                    controls
                    onLoadedMetadata={() => {
                      if (videoRef.current && playData.resumeSecond > 0) {
                        videoRef.current.currentTime = playData.resumeSecond;
                      }
                    }}
                  />
                  <div className="between" style={{ marginTop: 8 }}>
                    <div className="muted">
                      Resume từ DynamoDB: <strong>{playData.resumeSecond}s</strong> · TTL URL: {playData.expiresInSeconds}s
                    </div>
                    <button type="button" className="sm success" onClick={handleSaveCurrentTime}>
                      Lưu Heartbeat ngay
                    </button>
                  </div>
                </div>
              )}

              {lastHeartbeat && (
                <div className="item-box" style={{ marginTop: 12 }}>
                  <div className="mono">
                    <strong>DynamoDB Item mới nhất:</strong> pk={lastHeartbeat.pk} | sk={lastHeartbeat.sk} | watched={lastHeartbeat.watchedSeconds}s/{lastHeartbeat.durationSeconds}s ({lastHeartbeat.progressPercent}%) | completed={String(lastHeartbeat.completed)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
