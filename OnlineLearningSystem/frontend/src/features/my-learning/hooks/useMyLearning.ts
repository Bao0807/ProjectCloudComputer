import { useCallback, useEffect, useMemo, useState } from 'react';
import { ENROLLMENT_STATUS } from '@common/constants';
import type { EnrollmentResponse, EnrollmentStatus } from '@common/types';
import { getErrorMessage } from '@common/utils';
import { enrollmentService } from '@services/enrollmentService';
import { toast } from '@stores/toastStore';

export type EnrollmentFilterTab = 'ALL' | EnrollmentStatus;

export function useMyLearning() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<EnrollmentFilterTab>('ALL');
  const [cancelTarget, setCancelTarget] = useState<EnrollmentResponse | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEnrollments(await enrollmentService.listMine());
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const activeItems = enrollments.filter((e) => e.status !== ENROLLMENT_STATUS.CANCELLED);
    return {
      total: activeItems.length,
      active: enrollments.filter((e) => e.status === ENROLLMENT_STATUS.ACTIVE).length,
      completed: enrollments.filter((e) => e.status === ENROLLMENT_STATUS.COMPLETED).length,
      lessonsDone: activeItems.reduce((sum, e) => sum + (e.completedLessons || 0), 0)
    };
  }, [enrollments]);

  const filtered = useMemo(
    () => (tab === 'ALL' ? enrollments : enrollments.filter((e) => e.status === tab)),
    [enrollments, tab]
  );

  async function handleCancel() {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.courseId);
    try {
      await enrollmentService.cancel(cancelTarget.courseId);
      toast.info(`Đã hủy đăng ký khóa "${cancelTarget.courseTitle}".`);
      setCancelTarget(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleReactivate(courseId: number) {
    setBusyId(courseId);
    try {
      await enrollmentService.enroll(courseId);
      toast.success('Đã đăng ký lại khóa học!');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return {
    loading,
    tab,
    setTab,
    stats,
    filtered,
    cancelTarget,
    setCancelTarget,
    busyId,
    handleCancel,
    handleReactivate
  };
}
