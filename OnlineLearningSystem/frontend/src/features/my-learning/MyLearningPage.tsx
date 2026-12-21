import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap } from 'lucide-react';
import { ConfirmModal, EmptyState, LoadingState, PageMeta } from '@common/components';
import { ROUTES } from '@common/constants';
import { EnrollmentCard } from './components/EnrollmentCard';
import { MyLearningStats } from './components/MyLearningStats';
import { useMyLearning, type EnrollmentFilterTab } from './hooks/useMyLearning';

const TABS: Array<[EnrollmentFilterTab, string]> = [
  ['ALL', 'Tất cả'],
  ['ACTIVE', 'Đang học'],
  ['COMPLETED', 'Hoàn thành'],
  ['CANCELLED', 'Đã hủy']
];

export function MyLearningPage() {
  const vm = useMyLearning();

  return (
    <div className="container page-section">
      <PageMeta title="Học tập của tôi" />
      <div className="section-head">
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Học tập của tôi
          </h1>
          <p>Theo dõi tiến độ học tập và tiếp tục các bài giảng video đang xem dở.</p>
        </div>
        <Link to={ROUTES.HOME} className="btn btn-outline btn-sm">
          <BookOpen size={15} /> Khám phá thêm khóa học
        </Link>
      </div>

      <MyLearningStats {...vm.stats} />

      <div className="filter-bar">
        <div className="tab-group" role="tablist">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={vm.tab === key}
              className={`tab-btn ${vm.tab === key ? 'active' : ''}`}
              onClick={() => vm.setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {vm.loading ? (
        <LoadingState message="Đang tải danh sách khóa học đã đăng ký..." paddingTop={32} />
      ) : vm.filtered.length === 0 ? (
        <EmptyState
          icon={<GraduationCap size={24} />}
          title="Chưa có khóa học nào trong mục này"
          description="Khám phá danh mục khóa học để bắt đầu hành trình học tập mới."
          action={<Link to={ROUTES.HOME} className="btn btn-primary btn-sm">Xem danh mục khóa học</Link>}
        />
      ) : (
        <div className="course-grid">
          {vm.filtered.map((enr) => (
            <EnrollmentCard
              key={enr.id}
              enrollment={enr}
              busy={vm.busyId === enr.courseId}
              onRequestCancel={vm.setCancelTarget}
              onReactivate={vm.handleReactivate}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(vm.cancelTarget)}
        title="Hủy đăng ký khóa học?"
        description={
          vm.cancelTarget
            ? `Bạn chắc chắn muốn hủy đăng ký "${vm.cancelTarget.courseTitle}"? Bạn vẫn có thể đăng ký lại bất kỳ lúc nào.`
            : ''
        }
        confirmLabel="Hủy đăng ký"
        danger
        loading={Boolean(vm.busyId)}
        onConfirm={vm.handleCancel}
        onClose={() => vm.setCancelTarget(null)}
      />
    </div>
  );
}
