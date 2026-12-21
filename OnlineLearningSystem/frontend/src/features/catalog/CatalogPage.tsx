import { BookOpen } from 'lucide-react';
import { EmptyState, PageMeta } from '@common/components';
import { USER_ROLE } from '@common/constants';
import { CatalogCourseCard } from './components/CatalogCourseCard';
import { CatalogHero } from './components/CatalogHero';
import { ContinueWatchingStrip } from './components/ContinueWatchingStrip';
import { useCatalog, type CatalogFilter } from './hooks/useCatalog';

const FILTERS: Array<[CatalogFilter, string]> = [
  ['ALL', 'Tất cả'],
  ['ENROLLED', 'Đã đăng ký'],
  ['NOT_ENROLLED', 'Chưa đăng ký']
];

export function CatalogPage() {
  const vm = useCatalog();

  return (
    <div>
      <PageMeta title="Khóa học" />
      <CatalogHero
        loading={vm.loading}
        courseCount={vm.courses.length}
        totalLessons={vm.totalLessons}
        search={vm.search}
        onSearchChange={vm.setSearch}
      />

      <div className="container page-section">
        <ContinueWatchingStrip items={vm.continueItems} courseById={vm.courseById} />

        <section id="catalog">
          <div className="section-head">
            <div>
              <h2>Danh mục khóa học</h2>
              <p>
                {vm.loading
                  ? 'Đang tải danh sách khóa học...'
                  : `Hiển thị ${vm.filteredCourses.length} / ${vm.courses.length} khóa học đang mở`}
              </p>
            </div>
            {vm.user?.role === USER_ROLE.STUDENT && (
              <div className="tab-group" role="tablist" aria-label="Lọc khóa học">
                {FILTERS.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={vm.filterMode === key}
                    className={`tab-btn ${vm.filterMode === key ? 'active' : ''}`}
                    onClick={() => vm.setFilterMode(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {vm.loading ? (
            <div className="course-grid">
              {[1, 2, 3].map((n) => (
                <div key={n} className="course-card">
                  <div className="skeleton" style={{ aspectRatio: '16/9', borderRadius: 0 }} />
                  <div className="course-card-body">
                    <div className="skeleton" style={{ height: 20, width: '75%' }} />
                    <div className="skeleton" style={{ height: 14, width: '100%' }} />
                    <div className="skeleton" style={{ height: 14, width: '60%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : vm.filteredCourses.length === 0 ? (
            <EmptyState
              icon={<BookOpen size={24} />}
              title="Không tìm thấy khóa học phù hợp"
              description={
                vm.search
                  ? 'Hãy thử từ khóa tìm kiếm khác hoặc xóa bộ lọc.'
                  : 'Chưa có khóa học nào được xuất bản trên hệ thống.'
              }
              action={
                vm.search ? (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => vm.setSearch('')}>
                    Xóa tìm kiếm
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="course-grid">
              {vm.filteredCourses.map((course) => (
                <CatalogCourseCard
                  key={course.id}
                  course={course}
                  enrollment={vm.enrollmentByCourseId.get(course.id)}
                  isOwner={vm.user?.id === course.instructorId}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
