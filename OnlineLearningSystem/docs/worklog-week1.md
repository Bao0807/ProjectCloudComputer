# NHẬT KÝ LÀM VIỆC TUẦN 1 (WEEKLY WORKLOG — WEEK 1)

- **Môn học:** Cloud Computing (Đợt 2 — HK1 2026–2027)
- **Đề tài:** Online Learning System (Mini LMS) with Lecture Video Storage
- **Giảng viên hướng dẫn:** Huỳnh Xuân Phụng
- **Thời gian:** Tuần 1 (Từ ngày 04/12/2026 đến ngày 11/12/2026)
- **GitHub Repository:** [Bao0807/ProjectCloudComputer](https://github.com/Bao0807/ProjectCloudComputer.git)
- **Mục tiêu Tuần 1:** Study the services, design the architecture, draw the diagram, set up the foundation (VPC/IAM LabRole/S3...), and apply tags.

---

## 1. Chi Tiết Công Việc Thực Hiện

### A. Thành viên 1: Trần Như Bảo (MSSV: 24110161) — Tổng: 8.5 giờ

| STT | Nội dung công việc | Số giờ | Link minh chứng |
| :-: | :--- | :-: | :--- |
| 1 | Nghiên cứu tổng quan 5 dịch vụ AWS của đề bài (`Elastic Beanstalk`, `RDS`, `S3`, `DynamoDB`, `CloudWatch`) và các giới hạn bắt buộc trên AWS Learner Lab (`us-east-1`, `LabRole`, quota video ≤ 500 MB, không dùng CloudFront/MediaConvert). | 2.5h | |
| 2 | Phân tích yêu cầu nghiệp vụ Mini LMS và thiết kế UML 2.5 Class Diagram (Domain Model: `User`/`Instructor`/`Student`, `Course`, `Lesson`, `LectureVideo`, `Enrollment`, `LearningProgress` và Design-Level SOLID/Repository). | 2.5h | [Class Diagram](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/docs/evidence) |
| 3 | Setup Foundation mạng & bảo mật trên AWS (`us-east-1`):<br>- **Phân quyền (`IAM`):** Kiểm tra và sử dụng `LabRole` / `LabInstanceProfile` có sẵn của Learner Lab để các dịch vụ giao tiếp an toàn mà không cần hardcode Key.<br>- **Hạ tầng mạng (`VPC`):** Tạo VPC riêng (`lms-vpc`, `10.0.0.0/16`) gồm **2 Public Subnets** (cho app), **2 Private Subnets** (cách ly DB), Internet Gateway và **2 Gateway Endpoints miễn phí** (`S3`, `DynamoDB`).<br>- **Tường lửa (`Security Groups`):** Tạo SG cho ứng dụng (`lms-sg-app` mở port `80`/`8080`) và SG cho DB (`lms-sg-rds` chỉ cho phép kết nối port `5432` từ `lms-sg-app`). | 2.0h | [Ảnh IAM / VPC / SG](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/docs/evidence/week1) |
| 4 | Apply Tags & Kiểm tra chung: gắn đồng bộ 5 Tags chuẩn (`Project`, `Environment`, `Owner`, `CostCenter`, `ManagedBy`) cho toàn bộ tài nguyên mạng & bảo mật và đẩy tài liệu Tuần 1 lên Git. | 1.5h | [Ảnh Tags & Git Commit](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/docs/evidence/week1) |
| | **Tổng cộng** | **8.5h** | |

### B. Thành viên 2: Nguyễn Chí Tài (MSSV: 24110320) — Tổng: 8.0 giờ

| STT | Nội dung công việc | Số giờ | Link minh chứng |
| :-: | :--- | :-: | :--- |
| 1 | Nghiên cứu chuyên sâu 5 dịch vụ AWS & phân tích phương án kỹ thuật/chi phí: Elastic Beanstalk Single Instance (`t3.micro`) vs ECS, cơ chế S3 Presigned URL (`SigV4`), S3 Lifecycle `Standard` → `Standard-IA` (30 ngày, 128 KB), DynamoDB `On-Demand`, CloudWatch Logs/Alarms. | 2.5h | |
| 2 | Lên kế hoạch thiết kế kiến trúc tổng thể hệ thống Mini LMS: luồng xác thực & CRUD khóa học (RDS), luồng Direct-to-S3 Upload/Play qua Presigned URL, luồng heartbeat tiến độ học (DynamoDB), mô hình mạng Private cho RDS (Security Group Chaining). | 1.5h | |
| 3 | Vẽ AWS Architecture Diagram bằng Draw.io sử dụng bộ AWS Architecture Icons (thể hiện rõ Region `us-east-1`, VPC/Subnets/Security Groups, `LabRole`, 5 dịch vụ và thứ tự luồng dữ liệu, ghi rõ không dùng CloudFront/MediaConvert). | 1.5h | [AWS Architecture Diagram](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/docs/evidence) |
| 4 | Setup dịch vụ Lưu trữ, Cơ sở dữ liệu & Máy chủ trên AWS (`us-east-1`):<br>- **Lưu trữ video (`Amazon S3`):** Tạo Private Bucket (`lms-video-storage-baotai-dev`) chặn truy cập công khai (`Block All Public Access`), bật `CORS` (cho Presigned URL) và tạo Lifecycle Rule chuyển `Standard-IA` sau 30 ngày.<br>- **Cơ sở dữ liệu (`RDS` & `DynamoDB`):** Tạo **RDS PostgreSQL** (`db.t3.micro`, `Public Access = No`) đặt kín trong Private Subnet (`lms-rds-subnet-group`, `lms-sg-rds`) và bảng **DynamoDB** (`lms-learning-progress-dev`, `On-Demand`, khóa `pk`/`sk`).<br>- **Máy chủ & Giám sát (`Elastic Beanstalk` + `CloudWatch`):** Dựng Single EC2 chạy **Spring Boot** (`SERVER_PORT=5000`, `LabRole`/`LabInstanceProfile`) trong Public Subnet, nạp biến môi trường (`DB_*`, `S3_BUCKET_NAME`, `DYNAMODB_TABLE`) và bật đẩy log lên CloudWatch. | 2.5h | [Ảnh S3 / RDS / DDB / EB](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/docs/evidence/week1) |

| | **Tổng cộng** | **8.0h** | |