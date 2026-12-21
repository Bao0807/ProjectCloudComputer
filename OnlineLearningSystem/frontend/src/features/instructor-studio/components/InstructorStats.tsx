import { BookOpen, CheckCircle2, HardDrive, Layers } from 'lucide-react';
import { ProgressBar } from '@common/components';
import type { StorageQuotaResponse } from '@common/types';
import { calcPercent } from '@common/utils';

interface InstructorStatsProps {
  total: number;
  published: number;
  totalLessons: number;
  quota: StorageQuotaResponse | null;
}

export function InstructorStats({ total, published, totalLessons, quota }: InstructorStatsProps) {
  const quotaPct = calcPercent(quota?.usedBytes, quota?.maxQuotaBytes);

  return (
    <div className="kpi-grid">
      <div className="kpi-card">
        <div className="kpi-top">
          <span>Tổng khóa học</span>
          <span className="kpi-icon"><BookOpen size={18} /></span>
        </div>
        <div className="kpi-value">{total}</div>
        <div className="kpi-sub">Bạn đang quản lý</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-top">
          <span>Đã xuất bản</span>
          <span className="kpi-icon success"><CheckCircle2 size={18} /></span>
        </div>
        <div className="kpi-value">{published}</div>
        <div className="kpi-sub">Hiển thị công khai</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-top">
          <span>Tổng bài học</span>
          <span className="kpi-icon navy"><Layers size={18} /></span>
        </div>
        <div className="kpi-value">{totalLessons}</div>
        <div className="kpi-sub">Trên tất cả khóa học</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-top">
          <span>Dung lượng S3</span>
          <span className="kpi-icon warning"><HardDrive size={18} /></span>
        </div>
        <div className="kpi-value" style={{ fontSize: '1.35rem' }}>
          {quota ? `${quota.usedMB} / ${quota.maxQuotaMB} MB` : '—'}
        </div>
        <ProgressBar value={quotaPct} height={6} />
        <div className="kpi-sub">
          {quota ? `${quota.readyVideoCount} video READY · Còn trống ${quota.remainingMB} MB` : 'Đang tải...'}
        </div>
      </div>
    </div>
  );
}

export function QuotaSidebarCard({ quota }: { quota: StorageQuotaResponse }) {
  const quotaPct = calcPercent(quota.usedBytes, quota.maxQuotaBytes);
  return (
    <div className="card card-pad-sm">
      <div className="between" style={{ marginBottom: 8 }}>
        <span className="meta-item text-sm" style={{ fontWeight: 700 }}>
          <HardDrive size={16} color="#0369a1" /> Dung lượng S3
        </span>
        <span className="text-xs muted">{quota.usedMB} / {quota.maxQuotaMB} MB</span>
      </div>
      <ProgressBar value={quotaPct} />
      <div className="text-xs muted" style={{ marginTop: 6 }}>
        Còn trống {quota.remainingMB} MB · {quota.readyVideoCount} video READY
      </div>
    </div>
  );
}
