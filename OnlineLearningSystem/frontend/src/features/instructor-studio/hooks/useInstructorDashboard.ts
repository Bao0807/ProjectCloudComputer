import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { COURSE_STATUS, ROUTES } from '@common/constants';
import type { CourseStatus, CourseSummaryResponse, StorageQuotaResponse } from '@common/types';
import { getErrorMessage } from '@common/utils';
import { courseService } from '@services/courseService';
import { videoService } from '@services/videoService';
import { toast } from '@stores/toastStore';
import { getPublishBlockReason } from '../utils/publishRules';

export type InstructorTab = 'ALL' | CourseStatus;

export function useInstructorDashboard() {
  const navigate = useNavigate();

  const [courses, setCourses] = useState<CourseSummaryResponse[]>([]);
  const [quota, setQuota] = useState<StorageQuotaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<InstructorTab>('ALL');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CourseSummaryResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [list, quotaData] = await Promise.all([courseService.listMine(), videoService.getQuota()]);
      setCourses(list);
      setQuota(quotaData);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((c) => c.status === COURSE_STATUS.PUBLISHED).length,
      totalLessons: courses.reduce((sum, c) => sum + (c.lessonCount || 0), 0)
    }),
    [courses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => (tab === 'ALL' || c.status === tab) && (!q || c.title.toLowerCase().includes(q)));
  }, [courses, tab, search]);

  async function handleCreateCourse(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await courseService.create({ title: newTitle.trim(), description: newDesc.trim() });
      toast.success(`Đã tạo khóa học "${created.title}" (DRAFT).`);
      setCreateOpen(false);
      setNewTitle('');
      setNewDesc('');
      navigate(ROUTES.instructorCourse(created.id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function handleStatusChange(courseId: number, status: CourseStatus) {
    if (status === COURSE_STATUS.PUBLISHED) {
      const target = courses.find((c) => c.id === courseId);
      if (target) {
        const reason = getPublishBlockReason(target.lessonCount, target.readyVideoCount);
        if (reason) {
          toast.error(reason);
          return;
        }
      }
    }
    try {
      await courseService.updateStatus(courseId, status);
      toast.success(`Đã chuyển khóa học #${courseId} sang ${status}.`);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await courseService.remove(deleteTarget.id);
      toast.success(`Đã xóa khóa học "${deleteTarget.title}" và dọn video S3.`);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return {
    quota,
    loading,
    tab,
    setTab,
    search,
    setSearch,
    stats,
    filtered,
    createOpen,
    setCreateOpen,
    newTitle,
    setNewTitle,
    newDesc,
    setNewDesc,
    creating,
    handleCreateCourse,
    handleStatusChange,
    deleteTarget,
    setDeleteTarget,
    deleting,
    handleConfirmDelete
  };
}
