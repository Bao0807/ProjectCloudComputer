# Online Learning System (Mini LMS) — Cloud Computing

Hệ thống quản lý học tập trực tuyến nhỏ (Mini LMS) hỗ trợ giảng viên tải video bài giảng lên Amazon S3 và học viên xem video theo luồng Range `206`, đồng bộ tiến độ học tập qua DynamoDB. Đồ án môn **Cloud Computing (Đợt 2 — HK1 2026–2027)**, chạy trong giới hạn **AWS Academy Learner Lab** (`us-east-1`).

## Thành viên nhóm

- **GVHD:** Huỳnh Xuân Phụng
- **Trần Như Bảo** (`24110161`)
- **Nguyễn Chí Tài** (`24110320`)

## Kiến trúc tổng quan

![Sơ đồ kiến trúc hệ thống](OnlineLearningSystem/docs/evidence/Architecture.draw.io.png)

Các thành phần chính triển khai trên AWS (`us-east-1`):

- **Mạng (VPC `10.0.0.0/16`):** 2 public subnet (`10.0.1.0/24`, `10.0.2.0/24`), 2 private subnet (`10.0.11.0/24`, `10.0.12.0/24`), Internet Gateway, 2 Gateway Endpoints miễn phí cho **S3** và **DynamoDB** (gắn vào cả public và private route table), chuỗi Security Group `lms-sg-app` (`80/tcp`) → `lms-sg-rds` (`5432/tcp`).
- **Frontend:** React + TypeScript + Vite + Zustand (`CloudLearn`), build tĩnh và host trên bucket S3 riêng `lms-frontend-baotai-dev` (Static Website Hosting, SPA fallback `index.html`).
- **Backend API:** Spring Boot `3.5.16` (Java `21`), chạy trên **Elastic Beanstalk** `SingleInstance` (`Corretto 21 AL2023`, `t3.micro`, Nginx `:80` → Spring Boot `:5000`, `Basic` health do giới hạn `LabRole`).
- **CSDL quan hệ:** **Amazon RDS PostgreSQL `18.3`** (`db.t4g.micro`, private, mã hóa lưu trữ, Flyway migration `V1`–`V2`).
- **Lưu trữ video:** Bucket **Amazon S3** private `lms-video-storage-baotai-dev` (Block Public Access 4/4, SSE-S3, Lifecycle `videos/` → `STANDARD_IA` sau 30 ngày, CORS + `ExposeHeaders`, policy `DenyInsecureTransport` bắt buộc HTTPS). Upload/play đi trực tiếp trình duyệt ↔ S3 qua Presigned URL, không đi qua EC2.
- **Tiến độ học tập:** **Amazon DynamoDB** `lms-learning-progress-dev` (`PAY_PER_REQUEST`, khóa `pk`/`sk`).
- **Bảo mật & Giám sát:** **SSM Parameter Store** (`SecureString` `/lms/dev/db-password`, `/lms/dev/jwt-secret`), **CloudWatch** (3 Log Metric Filters, 5 Alarms, Dashboard `lms-dev-dashboard`), cảnh báo **SNS** (`lms-alerts-dev`).

## Cấu trúc repository

```text
.
├── README.md
└── OnlineLearningSystem/
    ├── backend/              # Spring Boot REST API, Flyway migrations, Maven & unit/E2E tests
    ├── frontend/             # CloudLearn (React + TS + Vite + Zustand, kiến trúc Feature-Based)
    ├── infra/                # 4 template CloudFormation (01..04), S3 SSL policy, scripts vận hành
    └── docs/                 # Worklog theo tuần, kịch bản demo, sơ đồ & ảnh minh chứng
```

Xem chi tiết riêng từng phần tại:
- Frontend: [OnlineLearningSystem/frontend/README.md](OnlineLearningSystem/frontend/README.md)
- Hạ tầng & scripts: [OnlineLearningSystem/infra/README.md](OnlineLearningSystem/infra/README.md)

## Chạy ở máy local

### 1. Backend (Spring Boot + PostgreSQL local)

Yêu cầu: Java 21, Maven (hoặc Maven đi kèm IntelliJ IDEA), Docker Desktop.

```powershell
cd OnlineLearningSystem\backend
docker compose -f docker-compose.local.yml up -d
```

Thiết lập biến môi trường tối thiểu trước khi chạy profile `local` (ví dụ trong PowerShell hoặc IntelliJ Run Configuration):
- `DB_HOST=localhost`, `DB_PORT=5432`, `DB_NAME=lmsdb`, `DB_USER=lmsadmin`, `DB_PASSWORD=<mat-khau-local>`
- `JWT_SECRET=<chuoi-ngau-nhien-toi-thieu-32-byte>`
- `AWS_REGION=us-east-1`, `S3_BUCKET_NAME=<bucket-s3>`, `DYNAMODB_TABLE=<bang-dynamodb>`

Chạy ứng dụng:

```powershell
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

Tài liệu API tương tác: `http://localhost:8080/swagger-ui.html`.

### 2. Frontend (React + Vite)

Yêu cầu: Node.js 20+.

```powershell
cd OnlineLearningSystem\frontend
copy .env.example .env
npm.cmd install
npm.cmd run dev
```

Mở `http://localhost:5173`. Có thể đặt `VITE_USE_MOCK=true` trong `.env` để duyệt giao diện độc lập không cần Backend (tài khoản mẫu: `instructor@demo.local` / `student@demo.local`, mật khẩu `demo-password`).

## Các nhóm API chính

| Nhóm | Endpoint | Ghi chú |
| :--- | :--- | :--- |
| Health | `GET /actuator/health` | Trả `{"status":"UP"}`, ẩn `components` khi chưa xác thực |
| Auth | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET/PATCH /api/v1/auth/me`, `PATCH /api/v1/auth/password` | JWT stateless, chặn `401` khi thiếu/hết hạn token |
| Courses | `GET/POST /api/v1/courses`, `GET/PATCH/DELETE /api/v1/courses/{id}`, `PATCH /api/v1/courses/{id}/status` | Chặn publish khóa học chưa có bài hoặc còn bài chưa có video `READY` |
| Lessons & Video | `POST/PATCH/DELETE /api/v1/lessons/...`, `upload-url`, `confirm`, `play-url` | Presigned `PUT`/`GET`, thay thế video an toàn, kiểm tra quota |
| Quota | `GET /api/v1/videos/quota` | Chỉ cho phép role `INSTRUCTOR` (trần 500 MB) |
| Enrollment & Progress | `POST /api/v1/courses/{id}/enroll`, `GET /api/v1/enrollments/my`, `POST /api/v1/progress/lessons/{lessonId}`, `GET /api/v1/courses/{id}/progress` | Heartbeat yêu cầu video `READY`, dùng thời lượng từ RDS, giữ high-water-mark |

## Lưu ý vận hành trong AWS Academy Learner Lab

- Giới hạn quyền **`LabRole` / `LabInstanceProfile`**: không tự tạo IAM Role/Policy mới, không dùng CloudFront, ACM, MediaConvert nên dùng **Basic health** trên Elastic Beanstalk và Static Website `HTTP` cho Frontend S3.
- **Tốc độ phát video từ VN sang `us-east-1`:** do không có CloudFront, một số nhà mạng tại Việt Nam định tuyến chậm đến S3 `us-east-1`; bật Cloudflare `1.1.1.1` khi test/demo giúp stream ổn định hơn.
- **Tiết kiệm chi phí:** sau khi test xong nên dừng RDS và hạ ASG Elastic Beanstalk về `0/0/0` (dùng [toggle-rds.ps1](OnlineLearningSystem/infra/scripts/toggle-rds.ps1)). Lưu ý AWS tự khởi động lại RDS sau 7 ngày.

## Nhật ký & minh chứng

- Tuần 1: [worklog-week1.md](OnlineLearningSystem/docs/worklog-week1.md) · [docs/evidence/week1](OnlineLearningSystem/docs/evidence/week1)
- Tuần 2: [worklog-week2.md](OnlineLearningSystem/docs/worklog-week2.md) · [docs/evidence/week2](OnlineLearningSystem/docs/evidence/week2)
- Tuần 3: [worklog-week3.md](OnlineLearningSystem/docs/worklog-week3.md) · [docs/evidence/week3](OnlineLearningSystem/docs/evidence/week3)
- Tuần 4: [worklog-week4.md](OnlineLearningSystem/docs/worklog-week4.md) · [docs/evidence/week4](OnlineLearningSystem/docs/evidence/week4)
- Kịch bản demo Tuần 4: [demo-script-week4.md](OnlineLearningSystem/docs/demo-script-week4.md)
