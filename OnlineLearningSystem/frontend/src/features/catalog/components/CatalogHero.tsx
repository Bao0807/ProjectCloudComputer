import { Search, Sparkles } from 'lucide-react';

interface CatalogHeroProps {
  loading: boolean;
  courseCount: number;
  totalLessons: number;
  search: string;
  onSearchChange: (val: string) => void;
}

export function CatalogHero({ loading, courseCount, totalLessons, search, onSearchChange }: CatalogHeroProps) {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div>
          <div className="hero-eyebrow">
            <Sparkles size={14} /> Cloud-Native Online Learning Platform
          </div>
          <h1>Học trực tuyến mượt mà, nâng cao kỹ năng mỗi ngày</h1>
          <p>
            Khám phá các khóa học chất lượng cao với video bài giảng phát trực tiếp từ Amazon S3 và tự động
            lưu vị trí học tập trên Amazon DynamoDB.
          </p>
          <div className="hero-search">
            <div className="hero-search-input-wrap">
              <Search size={18} />
              <input
                type="search"
                aria-label="Tìm kiếm khóa học"
                placeholder="Tìm kiếm khóa học hoặc giảng viên..."
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
            <a href="#catalog" className="btn btn-primary btn-sm" style={{ padding: '10px 18px' }}>
              Khám phá
            </a>
          </div>
        </div>

        <div className="hero-stats-card" aria-label="Thống kê nền tảng">
          <div className="hero-stat">
            <strong>{loading ? '—' : courseCount}</strong>
            <span>Khóa học đang mở</span>
          </div>
          <div className="hero-stat">
            <strong>{loading ? '—' : totalLessons}</strong>
            <span>Bài giảng video</span>
          </div>
          <div className="hero-stat">
            <strong>206</strong>
            <span>Range Streaming S3</span>
          </div>
          <div className="hero-stat">
            <strong>100%</strong>
            <span>Tự động lưu tiến độ</span>
          </div>
        </div>
      </div>
    </section>
  );
}
