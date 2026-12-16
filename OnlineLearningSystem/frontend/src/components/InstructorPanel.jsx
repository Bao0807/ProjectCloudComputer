import React, { useEffect, useState } from 'react';
import { apiRequest, detectVideoDuration, uploadFileToS3 } from '../api.js';

const S3_BUCKET_URL = 'https://lms-video-storage-baotai-dev.s3.us-east-1.amazonaws.com';

export default function InstructorPanel({ onNotify }) {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [quota, setQuota] = useState(null);

  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');

  const [uploadingLessonId, setUploadingLessonId] = useState(null);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadStep, setUploadStep] = useState('');
  const [previewVideo, setPreviewVideo] = useState(null);

  async function loadAll(keepCourseId) {
    try {
      const [coursesRes, quotaRes] = await Promise.all([
        apiRequest('/api/v1/courses?mine=true'),
        apiRequest('/api/v1/videos/quota')
      ]);
      setCourses(coursesRes.data || []);
      setQuota(quotaRes.data);

      const targetId = keepCourseId ?? selectedCourse?.id;
      if (targetId) {
        const detail = await apiRequest(`/api/v1/courses/${targetId}`);
        setSelectedCourse(detail.data);
      }
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function selectCourse(courseId) {
    try {
      setPreviewVideo(null);
      const res = await apiRequest(`/api/v1/courses/${courseId}`);
      setSelectedCourse(res.data);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleCreateCourse(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/v1/courses', {
        method: 'POST',
        body: JSON.stringify({ title: courseTitle, description: courseDesc })
      });
      setCourseTitle('');
      setCourseDesc('');
      onNotify('success', `Đã tạo khóa học #${res.data.id} (DRAFT)`);
      await loadAll(res.data.id);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleChangeStatus(courseId, status) {
    try {
      await apiRequest(`/api/v1/courses/${courseId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      onNotify('success', `Đã chuyển trạng thái khóa #${courseId} sang ${status}`);
      await loadAll(courseId);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleDeleteCourse(courseId) {
    if (!window.confirm(`Xóa khóa học #${courseId} và các video S3 liên quan?`)) return;
    try {
      await apiRequest(`/api/v1/courses/${courseId}`, { method: 'DELETE' });
      setSelectedCourse(null);
      setPreviewVideo(null);
      onNotify('success', `Đã xóa khóa học #${courseId}`);
      await loadAll(null);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleAddLesson(e) {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const res = await apiRequest(`/api/v1/courses/${selectedCourse.id}/lessons`, {
        method: 'POST',
        body: JSON.stringify({ title: lessonTitle })
      });
      setLessonTitle('');
      onNotify('success', `Đã thêm bài học #${res.data.id}`);
      await loadAll(selectedCourse.id);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleDeleteLesson(lessonId) {
    try {
      await apiRequest(`/api/v1/lessons/${lessonId}`, { method: 'DELETE' });
      onNotify('success', `Đã xóa bài học #${lessonId}`);
      await loadAll(selectedCourse.id);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleUploadVideo(lessonId, file) {
    if (!file) return;
    const contentType = file.type || 'video/mp4';
    setUploadingLessonId(lessonId);
    setUploadPercent(0);
    setUploadStep('1/3 Xin S3 Presigned PUT URL từ Spring Boot...');

    try {
      const durationSec = await detectVideoDuration(file);
      const presign = await apiRequest(`/api/v1/lessons/${lessonId}/video/upload-url`, {
        method: 'POST',
        body: JSON.stringify({ contentType, fileSizeBytes: file.size })
      });

      setUploadStep('2/3 Đang PUT video trực tiếp lên Amazon S3 (không qua EC2)...');
      const s3Res = await uploadFileToS3(
        presign.data.uploadUrl,
        file,
        contentType,
        (pct) => setUploadPercent(pct)
      );

      setUploadStep('3/3 Gọi /confirm để Backend kiểm tra S3 HeadObject...');
      const confirmed = await apiRequest(`/api/v1/lessons/${lessonId}/video/confirm`, {
        method: 'POST',
        body: JSON.stringify({ durationSec })
      });

      onNotify(
        'success',
        `Upload S3 thành công! Key: ${confirmed.data.s3Key} (${confirmed.data.fileSizeMB} MB, ETag: ${s3Res.etag || 'OK'})`
      );
      await loadAll(selectedCourse.id);
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setUploadingLessonId(null);
      setUploadStep('');
      setUploadPercent(0);
    }
  }

  async function handleDeleteVideo(lessonId) {
    try {
      await apiRequest(`/api/v1/lessons/${lessonId}/video`, { method: 'DELETE' });
      if (previewVideo?.lessonId === lessonId) setPreviewVideo(null);
      onNotify('success', `Đã xóa video S3 của bài học #${lessonId} và giải phóng quota`);
      await loadAll(selectedCourse.id);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handlePreviewVideo(lessonId) {
    try {
      const res = await apiRequest(`/api/v1/lessons/${lessonId}/video/play-url`);
      setPreviewVideo(res.data);
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleTestQuotaExceeded() {
    if (!selectedCourse || !selectedCourse.lessons?.length) {
      onNotify('error', 'Hãy tạo ít nhất 1 bài học trước để test giới hạn quota 500 MB');
      return;
    }
    const lessonId = selectedCourse.lessons[0].id;
    try {
      await apiRequest(`/api/v1/lessons/${lessonId}/video/upload-url`, {
        method: 'POST',
        body: JSON.stringify({ contentType: 'video/mp4', fileSizeBytes: 600000000 })
      });
    } catch (err) {
      onNotify('info', `Test Quota OK -> Backend trả HTTP ${err.status}: ${err.message}`);
    }
  }

  const quotaPct = quota && quota.maxQuotaBytes > 0
    ? Math.min(100, Math.round((quota.usedBytes / quota.maxQuotaBytes) * 100))
    : 0;

  return (
    <div>
      {quota && (
        <div className="card">
          <div className="between" style={{ marginBottom: 8 }}>
            <div>
              <strong>Dung lượng S3 toàn hệ thống (Quota Learner Lab):</strong>{' '}
              <span>{quota.usedMB} MB / {quota.maxQuotaMB} MB</span>{' '}
              <span className="muted">({quota.readyVideoCount} video READY)</span>
            </div>
            <button type="button" className="outline sm" onClick={handleTestQuotaExceeded}>
              Test vượt quota 600 MB (413)
            </button>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${quotaPct}%` }} />
          </div>
        </div>
      )}

      <div className="grid-2">
        <div>
          <div className="card">
            <h2>Tạo khóa học mới (RDS)</h2>
            <form className="stack" onSubmit={handleCreateCourse}>
              <div>
                <label>Tên khóa học</label>
                <input
                  required
                  minLength={3}
                  placeholder="VD: Cloud Computing with AWS"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                />
              </div>
              <div>
                <label>Mô tả</label>
                <textarea
                  rows={2}
                  placeholder="Mô tả ngắn nội dung khóa học..."
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
              </div>
              <button type="submit">Tạo khóa học (DRAFT)</button>
            </form>
          </div>

          <div className="card">
            <h2>Khóa học của tôi ({courses.length})</h2>
            <div className="stack">
              {courses.length === 0 && <div className="muted">Chưa có khóa học nào.</div>}
              {courses.map((c) => (
                <div
                  key={c.id}
                  className={`item-box ${selectedCourse?.id === c.id ? 'active' : ''}`}
                >
                  <div className="between">
                    <strong>#{c.id} {c.title}</strong>
                    <span className={`badge ${c.status === 'PUBLISHED' ? 'green' : c.status === 'DRAFT' ? 'amber' : ''}`}>
                      {c.status}
                    </span>
                  </div>
                  <div className="muted" style={{ margin: '4px 0 8px' }}>
                    {c.lessonCount} bài học
                  </div>
                  <div className="row">
                    <button type="button" className="sm" onClick={() => selectCourse(c.id)}>
                      Quản lý bài & Video
                    </button>
                    {c.status !== 'PUBLISHED' && (
                      <button type="button" className="sm success" onClick={() => handleChangeStatus(c.id, 'PUBLISHED')}>
                        Publish
                      </button>
                    )}
                    {c.status === 'PUBLISHED' && (
                      <button type="button" className="sm secondary" onClick={() => handleChangeStatus(c.id, 'ARCHIVED')}>
                        Archive
                      </button>
                    )}
                    <button type="button" className="sm danger" onClick={() => handleDeleteCourse(c.id)}>
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          {!selectedCourse ? (
            <div className="muted">Chọn một khóa học bên trái để thêm bài học và upload video trực tiếp lên Amazon S3.</div>
          ) : (
            <div>
              <div className="between" style={{ marginBottom: 10 }}>
                <div>
                  <h2 style={{ marginBottom: 2 }}>#{selectedCourse.id} {selectedCourse.title}</h2>
                  <div className="muted">{selectedCourse.description || 'Không có mô tả'}</div>
                </div>
                <span className={`badge ${selectedCourse.status === 'PUBLISHED' ? 'green' : 'amber'}`}>
                  {selectedCourse.status}
                </span>
              </div>

              <form className="row" onSubmit={handleAddLesson} style={{ marginBottom: 14 }}>
                <input
                  className="inline-input"
                  style={{ flex: 1 }}
                  required
                  minLength={2}
                  placeholder="Tên bài học mới (VD: Bài 1 - VPC & S3 Presigned URL)"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                />
                <button type="submit">Thêm bài học</button>
              </form>

              <div className="stack">
                {selectedCourse.lessons.length === 0 && (
                  <div className="muted">Chưa có bài học nào trong khóa này.</div>
                )}
                {selectedCourse.lessons.map((lesson) => (
                  <div key={lesson.id} className="item-box">
                    <div className="between">
                      <strong>Bài {lesson.orderIndex}: {lesson.title} (ID: {lesson.id})</strong>
                      <button type="button" className="sm danger" onClick={() => handleDeleteLesson(lesson.id)}>
                        Xóa bài
                      </button>
                    </div>

                    {lesson.video ? (
                      <div style={{ marginTop: 8 }}>
                        <div className="row" style={{ marginBottom: 6 }}>
                          <span className={`badge ${lesson.video.uploadStatus === 'READY' ? 'green' : 'amber'}`}>
                            {lesson.video.uploadStatus}
                          </span>
                          <span className="badge blue">{lesson.video.storageClass}</span>
                          <span className="muted">
                            {lesson.video.fileSizeMB} MB · {lesson.video.durationSec}s · {lesson.video.contentType}
                          </span>
                        </div>
                        <div className="mono muted" style={{ marginBottom: 8 }}>
                          S3 Key: {lesson.video.s3Key}
                        </div>
                        <div className="row">
                          <button type="button" className="sm" onClick={() => handlePreviewVideo(lesson.id)}>
                            Phát thử (Presigned GET)
                          </button>
                          <a
                            href={`${S3_BUCKET_URL}/${lesson.video.s3Key}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ fontSize: '0.8rem', color: '#dc2626', fontWeight: 600 }}
                          >
                            Mở link gốc S3 (Test Private 403)
                          </a>
                          <button type="button" className="sm outline" onClick={() => handleDeleteVideo(lesson.id)}>
                            Xóa video S3
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="muted" style={{ marginTop: 6 }}>Chưa có video bài giảng.</div>
                    )}

                    <div style={{ marginTop: 10 }}>
                      <label>Upload / thay thế video (.mp4, .webm — Direct-to-S3 PUT)</label>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        disabled={uploadingLessonId !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadVideo(lesson.id, file);
                          e.target.value = '';
                        }}
                      />
                      {uploadingLessonId === lesson.id && (
                        <div style={{ marginTop: 6 }}>
                          <div className="muted">{uploadStep} ({uploadPercent}%)</div>
                          <div className="progress-track" style={{ marginTop: 4 }}>
                            <div className="progress-fill green" style={{ width: `${uploadPercent}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {previewVideo && (
                <div style={{ marginTop: 16 }}>
                  <h3>Xem thử: {previewVideo.lessonTitle}</h3>
                  <video key={previewVideo.playUrl} src={previewVideo.playUrl} controls />
                  <div className="mono muted" style={{ marginTop: 4 }}>
                    Presigned GET TTL: {previewVideo.expiresInSeconds}s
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
