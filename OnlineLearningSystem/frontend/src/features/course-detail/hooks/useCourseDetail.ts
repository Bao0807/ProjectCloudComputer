import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ENROLLMENT_STATUS, ROUTES, USER_ROLE } from '@common/constants';
import type { CourseDetailResponse, CourseProgressResponse, EnrollmentResponse, LessonProgressResponse } from '@common/types';
import { getErrorMessage } from '@common/utils';
import { courseService } from '@services/courseService';
import { enrollmentService } from '@services/enrollmentService';
import { progressService } from '@services/progressService';
import { useAuthStore } from '@stores/authStore';
import { toast } from '@stores/toastStore';

export function useCourseDetail(courseId?: string) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [course, setCourse] = useState<CourseDetailResponse | null>(null);
  const [enrollment, setEnrollment] = useState<EnrollmentResponse | null>(null);
  const [progress, setProgress] = useState<CourseProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const loadData = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const detail = await courseService.getById(courseId, !user);
      setCourse(detail);

      if (user?.role === USER_ROLE.STUDENT) {
        const list = await enrollmentService.listMine();
        const found = list.find((e) => e.courseId === Number(courseId)) || null;
        setEnrollment(found);
        if (found && found.status !== ENROLLMENT_STATUS.CANCELLED) {
          setProgress(await progressService.getByCourse(courseId));
        } else {
          setProgress(null);
        }
      } else {
        setEnrollment(null);
        setProgress(null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [courseId, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const progressMap = useMemo(() => {
    const map = new Map<number, LessonProgressResponse>();
    (progress?.lessons || []).forEach((lp) => map.set(lp.lessonId, lp));
    return map;
  }, [progress]);

  const isOwner = Boolean(user && course && user.id === course.instructorId);
  const isActivelyEnrolled = Boolean(enrollment && enrollment.status !== ENROLLMENT_STATUS.CANCELLED);

  async function handleEnroll() {
    if (!courseId) return;
    if (!user) {
      navigate(ROUTES.LOGIN, { state: { from: ROUTES.courseDetail(courseId) } });
      return;
    }
    setActionBusy(true);
    try {
      await enrollmentService.enroll(courseId);
      toast.success('Đăng ký khóa học thành công!');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  }

  async function handleCancelEnrollment() {
    if (!courseId) return;
    setActionBusy(true);
    try {
      await enrollmentService.cancel(courseId);
      toast.info('Đã hủy đăng ký khóa học.');
      setConfirmCancel(false);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  }

  return {
    user,
    course,
    enrollment,
    progress,
    progressMap,
    isOwner,
    isActivelyEnrolled,
    loading,
    actionBusy,
    confirmCancel,
    setConfirmCancel,
    handleEnroll,
    handleCancelEnrollment
  };
}
