import { Plus, Search } from 'lucide-react';
import { ConfirmModal, PageMeta } from '@common/components';
import { CourseTable } from './components/CourseTable';
import { CreateCourseModal } from './components/CreateCourseModal';
import { InstructorStats } from './components/InstructorStats';
import { useInstructorDashboard, type InstructorTab } from './hooks/useInstructorDashboard';

const TABS: Array<[InstructorTab, string]> = [
  ['ALL', 'Tất cả'],
  ['PUBLISHED', 'Published'],
  ['DRAFT', 'Draft'],
  ['ARCHIVED', 'Archived']
];

export function InstructorDashboardPage() {
  const vm = useInstructorDashboard();

  return (
    <div className="container page-section">
      <PageMeta title="Kênh giảng viên" />
      <div className="section-head">
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Kênh giảng viên
          </h1>
          <p>Quản lý khóa học trên Amazon RDS và dung lượng video bài giảng trên Amazon S3.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => vm.setCreateOpen(true)}>
          <Plus size={17} /> Tạo khóa học mới
        </button>
      </div>

      <InstructorStats {...vm.stats} quota={vm.quota} />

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

        <div className="input-with-icon" style={{ minWidth: 260 }}>
          <Search size={16} className="left-icon" />
          <input
            type="search"
            className="input"
            aria-label="Tìm khóa học của tôi"
            placeholder="Tìm tên khóa học..."
            value={vm.search}
            onChange={(e) => vm.setSearch(e.target.value)}
          />
        </div>
      </div>

      <CourseTable
        courses={vm.filtered}
        loading={vm.loading}
        onCreateClick={() => vm.setCreateOpen(true)}
        onStatusChange={vm.handleStatusChange}
        onDeleteClick={vm.setDeleteTarget}
      />

      <CreateCourseModal
        open={vm.createOpen}
        title={vm.newTitle}
        description={vm.newDesc}
        creating={vm.creating}
        onTitleChange={vm.setNewTitle}
        onDescChange={vm.setNewDesc}
        onSubmit={vm.handleCreateCourse}
        onClose={() => vm.setCreateOpen(false)}
      />

      <ConfirmModal
        open={Boolean(vm.deleteTarget)}
        title="Xóa khóa học?"
        description={
          vm.deleteTarget
            ? `Bạn chắc chắn muốn xóa "${vm.deleteTarget.title}" cùng toàn bộ bài học và video trên S3? Hành động này không thể hoàn tác.`
            : ''
        }
        confirmLabel="Xóa khóa học"
        danger
        loading={vm.deleting}
        onConfirm={vm.handleConfirmDelete}
        onClose={() => vm.setDeleteTarget(null)}
      />
    </div>
  );
}
