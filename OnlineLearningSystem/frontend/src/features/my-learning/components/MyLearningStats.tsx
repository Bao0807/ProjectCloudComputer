import { Award, CheckCircle2, Clock, GraduationCap } from 'lucide-react';

interface MyLearningStatsProps {
  total: number;
  active: number;
  completed: number;
  lessonsDone: number;
}

export function MyLearningStats({ total, active, completed, lessonsDone }: MyLearningStatsProps) {
  return (
    <div className="kpi-grid">
      <div className="kpi-card">
        <div className="kpi-top">
          <span>Đang tham gia</span>
          <span className="kpi-icon"><GraduationCap size={18} /></span>
        </div>
        <div className="kpi-value">{total}</div>
        <div className="kpi-sub">Khóa học đang hoạt động</div>
      </div>
      <div className="kpi-card">
        <div className="kpi-top">
          <span>Đang học</span>
          <span className="kpi-icon warning"><Clock size={18} /></span>
        </div>
        <div className="kpi-value">{active}</div>
        <div className="kpi-sub">Chưa hoàn thành</div>
      </div>
      <div className="kpi-card">
        <div className="kpi-top">
          <span>Đã hoàn thành</span>
          <span className="kpi-icon success"><Award size={18} /></span>
        </div>
        <div className="kpi-value">{completed}</div>
        <div className="kpi-sub">Đạt 100% bài học</div>
      </div>
      <div className="kpi-card">
        <div className="kpi-top">
          <span>Bài đã hoàn thành</span>
          <span className="kpi-icon navy"><CheckCircle2 size={18} /></span>
        </div>
        <div className="kpi-value">{lessonsDone}</div>
        <div className="kpi-sub">Lưu trên DynamoDB</div>
      </div>
    </div>
  );
}
