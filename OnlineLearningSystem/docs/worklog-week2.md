# NHẬT KÝ LÀM VIỆC TUẦN 2 (WEEKLY WORKLOG — WEEK 2)

- **Môn học:** Cloud Computing (Đợt 2 — HK1 2026–2027)
- **Đề tài:** Online Learning System (Mini LMS) with Lecture Video Storage
- **Giảng viên hướng dẫn:** Huỳnh Xuân Phụng
- **Thời gian:** Tuần 2 (Từ ngày 12/12/2026 đến ngày 16/12/2026)
- **GitHub Repository:** [Bao0807/ProjectCloudComputer](https://github.com/Bao0807/ProjectCloudComputer.git)
- **Mục tiêu Tuần 2:** Implement the core features on AWS and test each component (hoàn thiện 3 luồng cốt lõi: xác thực + CRUD khóa học trên RDS, Direct-to-S3 upload/play qua Presigned URL, heartbeat tiến độ trên DynamoDB).

---

## 1. Chi Tiết Công Việc Thực Hiện

### A. Thành viên 1: Trần Như Bảo (MSSV: 24110161) — Tổng: 9.0 giờ

| Ngày | Nội dung công việc | Giờ | Dịch vụ AWS / Tài nguyên | Link minh chứng |
| :-: | :--- | :-: | :--- | :--- |
| 14/12 | Rà soát lại mạng VPC (`vpc-085df778e376bb674`), 4 subnets, 2 Gateway Endpoints (S3, DynamoDB) và Security Groups (`lms-sg-app`, `lms-sg-rds`); đóng cổng `8080` thừa trên `lms-sg-app` chỉ giữ cổng `80`. | 1.5h | VPC, Route Tables, VPC Endpoints, Security Groups (`sg-0ab37ae034e23f660`, `sg-0a1ee7b4292faecbf`) | [Ảnh VPC / SG (Tuần 1)](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/docs/evidence/week1) |
| 14/12 | Khởi tạo dự án Backend Spring Boot 3.5 (Java 21, Maven), cấu hình profile `local`/`aws`, Security CORS, Swagger UI và viết Flyway `V1__init_schema.sql` tạo 5 bảng (`users`, `courses`, `lessons`, `lecture_videos`, `enrollments`). | 2.5h | RDS PostgreSQL 18.3 (`lms-db-dev`, `lmsdb`) | [Nhánh `feature/core-rds-auth`](https://github.com/Bao0807/ProjectCloudComputer/tree/feature/core-rds-auth) · [Flyway V1 Schema](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/backend/src/main/resources/db/migration/V1__init_schema.sql) |
| 15/12 | Code các module xác thực JWT + BCrypt + phân quyền `INSTRUCTOR`/`STUDENT`, CRUD `Course`, `Lesson`, `Enrollment` (chống đăng ký trùng `409`, kiểm tra quyền sở hữu khóa học) và viết integration test `LmsEndToEndApiTest`. | 3.0h | RDS PostgreSQL, Spring Security | [Nhánh `feature/core-rds-auth`](https://github.com/Bao0807/ProjectCloudComputer/tree/feature/core-rds-auth) · [LmsEndToEndApiTest](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/backend/src/test/java/com/lms/LmsEndToEndApiTest.java) |
| 16/12 | Dựng giao diện React (Vite) cơ bản tại `OnlineLearningSystem/frontend/` nối trực tiếp vào EB URL (`localhost:5173`), chạy test end-to-end upload `.mp4` thẳng lên S3, test link gốc S3 bị `403`, phát `<video>` `206 Partial Content`, test RBAC (`403`) và kiểm chứng heartbeat lưu vào DynamoDB + cập nhật `COMPLETED 100%` trên RDS. | 2.0h | React + Vite, S3, DynamoDB, RDS, CloudWatch | [Frontend React](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/frontend) · [Ảnh S3 Bucket](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/05_s3_bucket_console.png) · [Ảnh S3 403 Private](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/05b_s3_403_private.png) · [Ảnh Student Play 206 & Progress](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/06_frontend_student_play_206_progress.png) · [Ảnh DynamoDB Items](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/07_dynamodb_progress_items.png) |
| | **Tổng cộng** | **9.0h** | | |

---

### B. Thành viên 2: Nguyễn Chí Tài (MSSV: 24110320) — Tổng: 9.0 giờ

| Ngày | Nội dung công việc | Giờ | Dịch vụ AWS / Tài nguyên | Link minh chứng |
| :-: | :--- | :-: | :--- | :--- |
| 14/12 | Rà soát chi phí Tuần 1, xóa môi trường EB cũ (`Tomcat 11`), tạo lại `lms-backend-dev` chạy `Corretto 21 on AL2023` (Java SE, `SERVER_PORT=5000`, `LabRole`/`LabInstanceProfile`, đủ 14 biến môi trường, 5 tags), đặt lại mật khẩu RDS và cập nhật S3 CORS. | 2.5h | Elastic Beanstalk, RDS (`lms-db-dev`), S3 (`lms-video-storage-baotai-dev`), IAM `LabRole` | [Ảnh EB Corretto 21 Green](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/01_eb_corretto21_green.png) |
| 15/12 | Code `AwsConfig` (AWS SDK v2 dùng `DefaultCredentialsProvider` lấy credentials tự động từ `LabInstanceProfile`), module S3 Video (`upload-url` prefix `videos/`, chặn vượt quota 500 MB `413`, `confirm` kiểm tra `HeadObject`, `play-url` kiểm tra enrollment) và module DynamoDB `LearningProgress` (`pk=USER#uid`, `sk=COURSE#cid#LESSON#lid`, 100% `GetItem`/`Query`). | 3.0h | Amazon S3, Amazon DynamoDB (`lms-learning-progress-dev`), IAM `LabInstanceProfile` | [Nhánh `feature/aws-s3-dynamodb`](https://github.com/Bao0807/ProjectCloudComputer/tree/feature/aws-s3-dynamodb) · [AwsConfig](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/backend/src/main/java/com/lms/config/AwsConfig.java) · [Module Video](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/backend/src/main/java/com/lms/video) · [Module Progress](https://github.com/Bao0807/ProjectCloudComputer/tree/main/OnlineLearningSystem/backend/src/main/java/com/lms/progress) |
| 16/12 | Cài JDK 21 (Amazon Corretto 21), cấu hình Maven trong IntelliJ, build `lms-backend.jar` (`lms-backend-version-1`), deploy lên Elastic Beanstalk, chuyển Health Reporting sang `Basic` cho tương thích `LabRole` và kiểm tra CloudWatch Logs `web.stdout.log` (startup Spring Boot, Swagger, `VideoService`). | 1.5h | Elastic Beanstalk, EC2 (`t3.micro`), CloudWatch Logs | [Ảnh EB Deploy Green](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/01_eb_corretto21_green.png) · [Ảnh CloudWatch Logs](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/08_cloudwatch_logs_eb.png) |
| 16/12 | Kiểm thử live backend trên Elastic Beanstalk: xác nhận `/actuator/health` (`PostgreSQL` `UP`), kiểm tra OpenAPI qua Swagger UI (`/swagger-ui/index.html`) và test đăng ký tài khoản `INSTRUCTOR`, hiển thị quota S3 `500 MB` + form tạo khóa học RDS trên giao diện React. | 2.0h | Elastic Beanstalk (`lms-backend-dev`), RDS, S3 | [Ảnh /actuator/health DB UP](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/02_actuator_health_db_up.png) · [Ảnh Swagger UI](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/03_swagger_ui_openapi.png) · [Ảnh Instructor Auth & Quota S3](https://github.com/Bao0807/ProjectCloudComputer/blob/main/OnlineLearningSystem/docs/evidence/week2/04_frontend_instructor_auth_quota.png) |
| | **Tổng cộng** | **9.0h** | | |
