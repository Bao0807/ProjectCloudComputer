import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_CONFIG, HEARTBEAT_INTERVAL_MS } from '@common/constants';
import type { CourseDetailResponse, CourseProgressResponse, LessonProgressResponse, PlayUrlResponse } from '@common/types';
import { getErrorMessage } from '@common/utils';
import { courseService } from '@services/courseService';
import { progressService } from '@services/progressService';
import { videoService } from '@services/videoService';
import { toast } from '@stores/toastStore';

export function useLearningPlayer(courseId?: string) {
  const [searchParams, setSearchParams] = useSearchParams();

  const [course, setCourse] = useState<CourseDetailResponse | null>(null);
  const [progress, setProgress] = useState<CourseProgressResponse | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [playData, setPlayData] = useState<PlayUrlResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [videoLoading, setVideoLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const playDataRef = useRef<PlayUrlResponse | null>(null);
  const activeLessonRef = useRef<number | null>(null);
  const resumedOnceRef = useRef(false);
  const urlFetchedAtRef = useRef(0);
  const retriedUrlRef = useRef(false);

  const currentPlayData = playData && playData.lessonId === activeLessonId ? playData : null;
  playDataRef.current = currentPlayData;
  activeLessonRef.current = activeLessonId;

  const progressMap = useMemo(() => {
    const map = new Map<number, LessonProgressResponse>();
    (progress?.lessons || []).forEach((lp) => map.set(lp.lessonId, lp));
    return map;
  }, [progress]);

  const activeIndex = useMemo(
    () => (course?.lessons || []).findIndex((l) => l.id === activeLessonId),
    [course, activeLessonId]
  );
  const activeLesson = activeIndex >= 0 && course ? course.lessons[activeIndex] : null;
  const activeProgress = activeLesson ? progressMap.get(activeLesson.id) : undefined;
  const prevLesson = activeIndex > 0 && course ? course.lessons[activeIndex - 1] : null;
  const nextLesson = course && activeIndex >= 0 && activeIndex < course.lessons.length - 1 ? course.lessons[activeIndex + 1] : null;

  const sendHeartbeat = useCallback(
    async (lessonId: number, watchedSeconds: number, durationSeconds: number, silent = true) => {
      if (!courseId) return;
      const safeDuration = Math.floor(durationSeconds || 0);
      if (safeDuration <= 0) return;
      setSaving(true);
      try {
        const res = await progressService.sendHeartbeat(lessonId, {
          watchedSeconds: Math.max(0, Math.floor(watchedSeconds || 0)),
          durationSeconds: safeDuration
        });
        setProgress(await progressService.getByCourse(courseId));
        setLastSyncedAt(new Date().toLocaleTimeString('vi-VN'));
        if (!silent) {
          toast.success(`Đã lưu tiến độ: ${res.progressPercent}%${res.completed ? ' — Hoàn thành bài học!' : ''}`);
        }
      } catch (err) {
        if (!silent) toast.error(getErrorMessage(err));
      } finally {
        setSaving(false);
      }
    },
    [courseId]
  );

  const refreshPlayUrl = useCallback(async (lessonId: number, resumeAtSeconds: number) => {
    setVideoLoading(true);
    try {
      const fresh = await videoService.getPlayUrl(lessonId);
      if (activeLessonRef.current !== lessonId) return;
      resumedOnceRef.current = false;
      urlFetchedAtRef.current = Date.now();
      setPlayData({ ...fresh, resumeSecond: Math.max(0, Math.floor(resumeAtSeconds)) });
    } catch (err) {
      if (activeLessonRef.current === lessonId) {
        setPlayData(null);
        toast.error(getErrorMessage(err));
      }
    } finally {
      if (activeLessonRef.current === lessonId) setVideoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!courseId) return undefined;
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const [courseData, progData] = await Promise.all([
          courseService.getById(courseId!),
          progressService.getByCourse(courseId!)
        ]);
        if (!active) return;
        setCourse(courseData);
        setProgress(progData);
        const requestedId = Number(searchParams.get('lesson'));
        const initial =
          courseData.lessons.find((l) => l.id === requestedId) ||
          courseData.lessons.find((l) => l.hasPlayableVideo) ||
          courseData.lessons[0];
        if (initial) setActiveLessonId(initial.id);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
      if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
    };
  }, [courseId]);

  useEffect(() => {
    if (!course || !activeLessonId) return undefined;
    const lesson = course.lessons.find((l) => l.id === activeLessonId);
    if (!lesson) return undefined;

    if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
    resumedOnceRef.current = false;
    retriedUrlRef.current = false;
    playDataRef.current = null;
    setPlayData(null);

    if (!lesson.hasPlayableVideo) {
      setVideoLoading(false);
      return undefined;
    }

    let active = true;
    setVideoLoading(true);
    videoService
      .getPlayUrl(lesson.id)
      .then((data) => {
        if (!active) return;
        urlFetchedAtRef.current = Date.now();
        setPlayData(data);
        heartbeatRef.current = window.setInterval(() => {
          const el = videoRef.current;
          const pd = playDataRef.current;
          if (el && pd && pd.lessonId === lesson.id && !el.paused && !el.ended) {
            sendHeartbeat(lesson.id, el.currentTime, el.duration || pd.durationSec, true);
          }
        }, HEARTBEAT_INTERVAL_MS);
      })
      .catch((err) => {
        if (!active) return;
        setPlayData(null);
        toast.error(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setVideoLoading(false);
      });

    return () => {
      active = false;
      if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
    };
  }, [activeLessonId, course, sendHeartbeat]);

  function selectLesson(lessonId: number) {
    if (lessonId === activeLessonRef.current) return;
    const el = videoRef.current;
    const pd = playDataRef.current;
    if (el && pd && activeLessonRef.current && pd.lessonId === activeLessonRef.current && el.currentTime > 0) {
      sendHeartbeat(activeLessonRef.current, el.currentTime, el.duration || pd.durationSec, true);
    }
    playDataRef.current = null;
    setPlayData(null);
    setActiveLessonId(lessonId);
    setSearchParams({ lesson: String(lessonId) }, { replace: true });
  }

  function handleSaveNow() {
    const pd = playDataRef.current;
    if (!activeLesson || !pd || pd.lessonId !== activeLesson.id) return;
    sendHeartbeat(activeLesson.id, videoRef.current?.currentTime || 0, videoRef.current?.duration || pd.durationSec, false);
  }

  function handleMockComplete() {
    if (!APP_CONFIG.USE_MOCK || !activeLesson || !activeLesson.hasPlayableVideo) return;
    const duration = Math.floor(activeLesson.video?.durationSec || 0);
    if (duration > 0) sendHeartbeat(activeLesson.id, duration, duration, false);
  }

  function handleLoadedMetadata() {
    const pd = playDataRef.current;
    if (videoRef.current && !resumedOnceRef.current && pd && pd.lessonId === activeLessonRef.current && pd.resumeSecond > 0) {
      resumedOnceRef.current = true;
      videoRef.current.currentTime = pd.resumeSecond;
    }
  }

  function handlePause() {
    const el = videoRef.current;
    const pd = playDataRef.current;
    if (el && activeLesson && pd && pd.lessonId === activeLesson.id && el.currentTime > 0 && !el.ended) {
      sendHeartbeat(activeLesson.id, el.currentTime, el.duration || pd.durationSec, true);
    }
  }

  function handleEnded() {
    const pd = playDataRef.current;
    if (!activeLesson || !pd || pd.lessonId !== activeLesson.id) return;
    sendHeartbeat(activeLesson.id, videoRef.current?.duration || pd.durationSec, videoRef.current?.duration || pd.durationSec, false);
  }

  function handleVideoError() {
    if (APP_CONFIG.USE_MOCK) return;
    const pd = playDataRef.current;
    if (!activeLesson || !pd || pd.lessonId !== activeLesson.id) return;
    if (retriedUrlRef.current) {
      toast.error('Không thể phát video bài giảng. Vui lòng thử tải lại trang.');
      return;
    }
    retriedUrlRef.current = true;
    const resumeAt = videoRef.current?.currentTime || pd.resumeSecond || 0;
    toast.info('Liên kết video có thể đã hết hạn, đang làm mới Presigned URL...');
    refreshPlayUrl(activeLesson.id, resumeAt);
  }

  function handlePlayAttempt() {
    if (APP_CONFIG.USE_MOCK) return;
    const pd = playDataRef.current;
    if (!activeLesson || !pd || pd.lessonId !== activeLesson.id || !urlFetchedAtRef.current) return;
    const elapsedSec = (Date.now() - urlFetchedAtRef.current) / 1000;
    if (elapsedSec >= Math.max(30, pd.expiresInSeconds - 30)) {
      const resumeAt = videoRef.current?.currentTime || pd.resumeSecond || 0;
      refreshPlayUrl(activeLesson.id, resumeAt);
    }
  }

  function handleRestart() {
    if (videoRef.current) videoRef.current.currentTime = 0;
  }

  return {
    course,
    progress,
    progressMap,
    activeLessonId,
    activeLesson,
    activeProgress,
    prevLesson,
    nextLesson,
    playData: currentPlayData,
    loading,
    videoLoading,
    saving,
    lastSyncedAt,
    videoRef,
    selectLesson,
    handleSaveNow,
    handleMockComplete,
    handleLoadedMetadata,
    handlePause,
    handleEnded,
    handleVideoError,
    handlePlayAttempt,
    handleRestart
  };
}
