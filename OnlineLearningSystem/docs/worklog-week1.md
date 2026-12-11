# NHẬT KÝ LÀM VIỆC TUẦN 1 (WEEKLY WORKLOG — WEEK 1)

- **Môn học:** Cloud Computing (Đợt 2 — HK1 2026–2027)
- **Đề tài:** Online Learning System (Mini LMS) with Lecture Video Storage
- **Giảng viên hướng dẫn:** Huỳnh Xuân Phụng
- **Thời gian:** Tuần 1 (Từ ngày 04/12/2026 đến ngày 11/12/2026)
- **GitHub Repository:** [Bao0807/ProjectCloudComputer](https://github.com/Bao0807/ProjectCloudComputer.git)
- **Mục tiêu Tuần 1:** Study the services, design the architecture, draw the diagram, set up the foundation (VPC/IAM LabRole/S3...), and apply tags.

---

## 1. Chi Tiết Công Việc Thực Hiện

### A. Thành viên 1: Trần Như Bảo — Tổng: 7.5 giờ

| STT | Nội dung công việc | Số giờ | Link minh chứng |
| :-: | :--- | :-: | :--- |
| 1 | Nghiên cứu tổng quan 5 dịch vụ AWS của đề bài (`Elastic Beanstalk`, `RDS`, `S3`, `DynamoDB`, `CloudWatch`) và các giới hạn bắt buộc trên AWS Learner Lab (`us-east-1`, `LabRole`, quota video ≤ 500 MB, không dùng CloudFront/MediaConvert). | 1.5h | |
| 2 | Phân tích yêu cầu nghiệp vụ Mini LMS và thiết kế UML 2.5 Class Diagram (Domain Model: `User`/`Instructor`/`Student`, `Course`, `Lesson`, `LectureVideo`, `Enrollment`, `LearningProgress` và Design-Level SOLID/Repository). | 2.5h | [Class Diagram](<link-minh-chung-2>) |
| 3 | Setup Foundation mạng & bảo mật trên AWS (`us-east-1`):<br>- **Phân quyền (`IAM`):** Kiểm tra và sử dụng `LabRole` / `LabInstanceProfile` có sẵn của Learner Lab để các dịch vụ giao tiếp an toàn mà không cần hardcode Key.<br>- **Hạ tầng mạng (`VPC`):** Tạo VPC riêng (`lms-vpc`, `10.0.0.0/16`) gồm **2 Public Subnets** (cho app), **2 Private Subnets** (cách ly DB), Internet Gateway và **2 Gateway Endpoints miễn phí** (`S3`, `DynamoDB`).<br>- **Tường lửa (`Security Groups`):** Tạo SG cho ứng dụng (`lms-sg-app` mở port `80`/`8080`) và SG cho DB (`lms-sg-rds` chỉ cho phép kết nối port `5432` từ `lms-sg-app`). | 2.0h | [Ảnh IAM / VPC / SG](<link-minh-chung-4>) |
| 4 | Apply Tags & Kiểm tra chung: gắn đồng bộ 5 Tags chuẩn (`Project`, `Environment`, `Owner`, `CostCenter`, `ManagedBy`) cho toàn bộ tài nguyên mạng & bảo mật; kiểm chứng bằng AWS CLI/CloudShell; khởi tạo Git repo ([ProjectCloudComputer](https://github.com/Bao0807/ProjectCloudComputer.git)) và đẩy tài liệu Tuần 1 lên Git. | 1.5h | [Ảnh Tags & Git Commit](https://github.com/Bao0807/ProjectCloudComputer.git) |
| | **Tổng cộng** | **7.5h** | |