import { Cloud, Database, ShieldCheck } from 'lucide-react';

export function AuthBrandPanel() {
  return (
    <section className="auth-brand-side">
      <h1>Nền tảng học tập trực tuyến trên AWS</h1>
      <p>
        Thiết kế theo kiến trúc tách rời Backend Spring Boot & Frontend React, tối ưu cho phát video bài giảng
        và theo dõi tiến độ theo thời gian thực.
      </p>
      <div className="feature-list">
        <div className="feature-item">
          <span className="feature-icon"><Cloud size={18} /></span>
          <div>
            <strong>Direct-to-S3 Video Streaming</strong>
            <span>Upload & phát video qua Presigned URL bảo mật với HTTP 206 Range Request.</span>
          </div>
        </div>
        <div className="feature-item">
          <span className="feature-icon"><Database size={18} /></span>
          <div>
            <strong>Lưu tiến độ bằng DynamoDB</strong>
            <span>Ghi nhận heartbeat khi xem và khôi phục chính xác giây học dở.</span>
          </div>
        </div>
        <div className="feature-item">
          <span className="feature-icon"><ShieldCheck size={18} /></span>
          <div>
            <strong>Bảo mật JWT & Phân quyền RBAC</strong>
            <span>Xác thực không trạng thái, tách biệt rõ quyền Giảng viên và Học viên.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
