import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALLOWED_VIDEO_TYPES, COURSE_STATUS, MAX_VIDEO_SIZE_BYTES, ROUTES } from '@common/constants';
import type { CourseDetailResponse, CourseStatus, LessonResponse, PlayUrlResponse, StorageQuotaResponse } from '@common/types';
import { detectVideoDuration, getErrorMessage } from '@common/utils';
import { courseService } from '@services/courseService';
import { videoService } from '@services/videoService';
import { toast } from '@stores/toastStore';
import { getPublishBlockReason } from '../utils/publishRules';

export interface EditorConfirmState {
  type: 'delete-course' | 'delete-lesson' | 'delete-video';
  lessonId?: number;
  title: string;
  description: string;
}

export function useCourseEditor(courseId?: string) {
  const navigate = useNavigate();

  const [course, setCourse] = useState<CourseDetailResponse | null>(null);
  const [quota, setQuota] = useState<StorageQuotaResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);

  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [addingLesson, setAddingLesson] = useState(false);

  const [uploadingLessonId, setUploadingLessonId] = useState<number | null>(null);
  const [uploadStep, setUploadStep] = useState('');
  const [uploadPercent, setUploadPercent] = useState(0);

  const [previewVideo, setPreviewVideo] = useState<PlayUrlResponse | null>(null);
  const [confirmState, setConfirmState] = useState<EditorConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAll = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const [detail, quotaData] = await Promise.all([courseService.getById(courseId), videoService.getQuota()]);
      setCourse(detail);
      setTitle(detail.title || '');
      setDescription(detail.description || '');
      setQuota(quotaData);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSaveCourse(e: FormEvent) {
    e.preventDefault();
    if (!courseId) return;
    setSavingCourse(true);
    try {
      const updated = await courseService.update(courseId, { title: title.trim(), description: description.trim() });
      setCourse(updated);
      toast.success('Đã lưu thông tin khóa học.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleStatus(status: CourseStatus) {
    if (!courseId) return;
    if (status === COURSE_STATUS.PUBLISHED && course) {
      const readyCount = course.lessons.filter((l) => l.hasPlayableVideo).length;
      const reason = getPublishBlockReason(course.lessons.length, readyCount);
      if (reason) {
        toast.error(reason);
        return;
      }
    }
    try {
      setCourse(await courseService.updateStatus(courseId, status));
      toast.success(`Đã chuyển trạng thái khóa học sang ${status}.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleAddLesson(e: FormEvent) {
    e.preventDefault();
    if (!courseId || !newLessonTitle.trim()) return;
    setAddingLesson(true);
    try {
      await courseService.addLesson(courseId, { title: newLessonTitle.trim() });
      setNewLessonTitle('');
      toast.success('Đã thêm bài học mới.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAddingLesson(false);
    }
  }

  async function handleSaveLessonTitle(lesson: LessonResponse, nextTitle: string) {
    if (!nextTitle.trim()) return;
    try {
      await courseService.updateLesson(lesson.id, { title: nextTitle.trim(), orderIndex: lesson.orderIndex });
      toast.success('Đã cập nhật tên bài học.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleMoveLesson(index: number, direction: -1 | 1) {
    if (!courseId || !course) return;
    const lessons = [...course.lessons];
    const target = index + direction;
    if (target < 0 || target >= lessons.length) return;
    [lessons[index], lessons[target]] = [lessons[target], lessons[index]];
    try {
      await courseService.reorderLessons(courseId, { lessonIds: lessons.map((l) => l.id) });
      toast.success('Đã cập nhật thứ tự bài học.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleUploadVideo(lesson: LessonResponse, file: File) {
    const contentType = (file.type || '').toLowerCase();
    if (!(ALLOWED_VIDEO_TYPES as readonly string[]).includes(contentType)) {
      toast.error('Chỉ hỗ trợ định dạng video/mp4 hoặc video/webm.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_VIDEO_SIZE_BYTES) {
      toast.error('Dung lượng video phải lớn hơn 0 và không vượt quá 100 MB.');
      return;
    }
    setUploadingLessonId(lesson.id);
    setUploadPercent(0);
    setUploadStep('Bước 1/3: Đang xin S3 Presigned PUT URL...');
    try {
      const durationSec = await detectVideoDuration(file);
      const presign = await videoService.createUploadUrl(lesson.id, { contentType, fileSizeBytes: file.size });
      setUploadStep('Bước 2/3: Đang tải trực tiếp lên Amazon S3...');
      const putRes = await videoService.uploadDirectToS3(presign.uploadUrl, file, contentType, setUploadPercent);
      setUploadStep('Bước 3/3: Đang xác thực HeadObject trên Backend...');
      const confirmed = await videoService.confirmUpload(lesson.id, { durationSec });
      toast.success(`Upload thành công (${confirmed.fileSizeMB} MB, ETag: ${putRes.etag || 'OK'}).`);
      await loadAll();
    } catch (err) {
      const msg = getErrorMessage(err);
      toast.error(lesson.hasPlayableVideo ? `Thay video lỗi: ${msg}. Video cũ vẫn được giữ nguyên an toàn.` : msg);
    } finally {
      setUploadingLessonId(null);
      setUploadStep('');
      setUploadPercent(0);
    }
  }

  async function handlePreview(lessonId: number) {
    try {
      setPreviewVideo(await videoService.getPlayUrl(lessonId));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function runConfirmedAction() {
    if (!confirmState || !courseId) return;
    setConfirmBusy(true);
    try {
      if (confirmState.type === 'delete-course') {
        await courseService.remove(courseId);
        toast.success('Đã xóa khóa học.');
        navigate(ROUTES.INSTRUCTOR, { replace: true });
        return;
      }
      if (confirmState.type === 'delete-lesson' && confirmState.lessonId) {
        await courseService.deleteLesson(confirmState.lessonId);
        toast.success('Đã xóa bài học.');
      }
      if (confirmState.type === 'delete-video' && confirmState.lessonId) {
        await videoService.deleteVideo(confirmState.lessonId);
        toast.success('Đã xóa video S3 và giải phóng dung lượng.');
      }
      setConfirmState(null);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmBusy(false);
    }
  }

  return {
    course,
    quota,
    loading,
    title,
    setTitle,
    description,
    setDescription,
    savingCourse,
    newLessonTitle,
    setNewLessonTitle,
    addingLesson,
    uploadingLessonId,
    uploadStep,
    uploadPercent,
    previewVideo,
    setPreviewVideo,
    confirmState,
    setConfirmState,
    confirmBusy,
    handleSaveCourse,
    handleStatus,
    handleAddLesson,
    handleSaveLessonTitle,
    handleMoveLesson,
    handleUploadVideo,
    handlePreview,
    runConfirmedAction
  };
}
