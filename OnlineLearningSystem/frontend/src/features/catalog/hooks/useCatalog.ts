import { useEffect, useMemo, useState } from 'react';
import { ENROLLMENT_STATUS, USER_ROLE } from '@common/constants';
import type { CourseSummaryResponse, EnrollmentResponse, LessonProgressResponse } from '@common/types';
import { getErrorMessage } from '@common/utils';
import { courseService } from '@services/courseService';
import { enrollmentService } from '@services/enrollmentService';
import { progressService } from '@services/progressService';
import { useAuthStore } from '@stores/authStore';
import { toast } from '@stores/toastStore';

export type CatalogFilter = 'ALL' | 'ENROLLED' | 'NOT_ENROLLED';

export function useCatalog() {
  const user = useAuthStore((s) => s.user);

  const [courses, setCourses] = useState<CourseSummaryResponse[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [recentProgress, setRecentProgress] = useState<LessonProgressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<CatalogFilter>('ALL');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const list = await courseService.listPublic(!user);
        if (!active) return;
        setCourses(list);

        if (user?.role === USER_ROLE.STUDENT) {
          const [enrList, progList] = await Promise.all([
            enrollmentService.listMine(),
            progressService.listMine()
          ]);
          if (!active) return;
          setEnrollments(enrList);
          setRecentProgress(progList);
        } else {
          setEnrollments([]);
          setRecentProgress([]);
        }
      } catch (err) {
        if (active) toast.error(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const enrollmentByCourseId = useMemo(() => {
    const map = new Map<number, EnrollmentResponse>();
    enrollments.forEach((e) => {
      if (e.status !== ENROLLMENT_STATUS.CANCELLED) map.set(e.courseId, e);
    });
    return map;
  }, [enrollments]);

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const continueItems = useMemo(() => {
    if (user?.role !== USER_ROLE.STUDENT || !recentProgress.length) return [];
    return [...recentProgress]
      .filter((lp) => enrollmentByCourseId.has(lp.courseId))
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .slice(0, 3);
  }, [user, recentProgress, enrollmentByCourseId]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const matchSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.instructorName || '').toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (filterMode === 'ENROLLED') return enrollmentByCourseId.has(c.id);
      if (filterMode === 'NOT_ENROLLED') return !enrollmentByCourseId.has(c.id);
      return true;
    });
  }, [courses, search, filterMode, enrollmentByCourseId]);

  const totalLessons = useMemo(() => courses.reduce((sum, c) => sum + (c.lessonCount || 0), 0), [courses]);

  return {
    user,
    courses,
    filteredCourses,
    continueItems,
    courseById,
    enrollmentByCourseId,
    totalLessons,
    loading,
    search,
    setSearch,
    filterMode,
    setFilterMode
  };
}
