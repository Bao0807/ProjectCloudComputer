# NHẬT KÝ LÀM VIỆC TUẦN 4 (WEEKLY WORKLOG — WEEK 4)

- **Môn học:** Cloud Computing (Đợt 2 — HK1 2026–2027)
- **Đề tài:** Online Learning System (Mini LMS) with Lecture Video Storage
- **Giảng viên hướng dẫn:** Huỳnh Xuân Phụng
- **Thời gian:** Tuần 4 (Từ ngày 24/12/2026 đến ngày 29/12/2026)
- **GitHub Repository:** [Bao0807/ProjectCloudComputer](https://github.com/Bao0807/ProjectCloudComputer.git)
- **Mục tiêu Tuần 4:** Overall testing, cost optimization, resource cleanup, and writing the report and demo (hoàn thiện bộ IaC CloudFormation, chạy tổng duyệt E2E, gỡ secret plaintext khỏi Elastic Beanstalk, tối ưu chi phí, cập nhật sơ đồ kiến trúc, quay video demo 5–7 phút và hoàn thiện báo cáo).

> **Ghi chú phân công so với kế hoạch cuối Tuần 3:** Nhóm điều chỉnh lại để Tài tập trung hoàn thiện sơ đồ kiến trúc khớp 100% hạ tầng và quay video demo 5–7 phút; Bảo đảm nhận toàn bộ phần IaC (`01`, `02`, `04`), scripts vận hành, tài liệu, tổng duyệt AWS và gỡ secret plaintext trên EB.

---

## 1. Chi Tiết Công Việc Thực Hiện

### A. Thành viên 1: Trần Như Bảo (MSSV: 24110161) — Tổng: 9.0 giờ

| Ngày | Nội dung công việc | Giờ | Dịch vụ AWS / Tài nguyên | Link minh chứng |
| :-: | :--- | :-: | :--- | :--- |
| 26/12 | Tối ưu chi phí định kỳ sau Tuần 3: dừng RDS `lms-db-dev` (`stopped`), hạ Auto Scaling Group của Elastic Beanstalk xuống `0/0/0` để tắt EC2 khi không kiểm thử (giữ nguyên cấu hình EB & EIP) và ghi nhận hướng dẫn bật/tắt nhanh. | 1.0h | RDS (`lms-db-dev`), Elastic Beanstalk / ASG, Cost Explorer | [Script `toggle-rds.ps1`](../infra/scripts/toggle-rds.ps1) |
| 29/12 | Hoàn thiện bộ IaC CloudFormation & script tự động hóa: viết `01-network.yaml`, `02-data-storage.yaml`, `04-app-eb.yaml`, `infra/README.md` và 3 script `smoke-test.ps1`, `deploy-backend.ps1`, `toggle-rds.ps1`; kiểm tra cú pháp PowerShell (4/4 OK), kiểm tra policy JSON và validate 3 template mới bằng `aws cloudformation validate-template` (không deploy chồng lên tài nguyên Lab hiện có). | 2.5h | CloudFormation (`us-east-1`), PowerShell | [`01-network.yaml`](../infra/01-network.yaml) · [`02-data-storage.yaml`](../infra/02-data-storage.yaml) · [`04-app-eb.yaml`](../infra/04-app-eb.yaml) · [`infra/README.md`](../infra/README.md) · [`smoke-test.ps1`](../infra/scripts/smoke-test.ps1) · [`deploy-backend.ps1`](../infra/scripts/deploy-backend.ps1) · [Ảnh validate CloudFormation](./evidence/week4/cloudformation_validate_all.png) |
| 29/12 | Rà soát tổng thể repository trước khi push: cập nhật `backend/.gitignore` (thêm `!.env.example`), quét secret/dữ liệu cá nhân/file build thừa, kiểm tra quy tắc kiến trúc Frontend (`typecheck` & `build` PASS, 2354 modules) và chạy lại test Backend (`BUILD SUCCESS`, 6/6 test PASS); viết `README.md` gốc và kịch bản video demo 5–7 phút `demo-script-week4.md`. | 2.0h | Spring Boot, React + Vite, Git | [`README.md`](../../README.md) · [`demo-script-week4.md`](./demo-script-week4.md) · [`backend/.gitignore`](../backend/.gitignore) |
| 29/12 | Hardening cấu hình Elastic Beanstalk chạy thuần SSM Parameter Store: kiểm tra danh sách biến môi trường EB (`describe-configuration-settings`), gỡ bỏ 2 biến plaintext `DB_PASSWORD` và `JWT_SECRET`, khởi động lại ứng dụng và xác nhận log `web.stdout.log` nạp secret thành công từ `/lms/dev/db-password` và `/lms/dev/jwt-secret`. | 1.5h | Elastic Beanstalk (`lms-backend-dev`), AWS SSM Parameter Store, CloudWatch Logs | [Ảnh EB không còn plaintext secret](./evidence/week4/eb_env_no_plaintext_secrets.png) · [Ảnh log nạp thuần SSM](./evidence/week4/cloudwatch_ssm_pure_startup.png) |
| 29/12 | Tổng duyệt end-to-end trên môi trường live & rà soát chi phí: xác nhận 7/7 mục đạt (`/actuator/health` trả `{"status":"UP"}` không lộ `components`, `GET /` `200` đủ 4 security headers, CORS preflight `200` cho Frontend S3, `400` bad ID, `401` quota không token, S3 video gốc HTTP/HTTPS đều `403`) và kiểm tra chi phí thực tế cuối tháng (**`$11.38`**, dự báo giảm từ `$14.36` xuống **`$11.97`** nhờ tắt RDS & ASG ngoài giờ test). | 2.0h | Elastic Beanstalk, RDS, S3, Cost Explorer | [Ảnh E2E smoke test 7/7 PASS](./evidence/week4/e2e_smoke_test_live.png) · [Ảnh Cost & Usage cuối kỳ](./evidence/week4/cost_explorer_week4.png) |
| | **Tổng cộng** | **9.0h** | | |

---

### B. Thành viên 2: Nguyễn Chí Tài (MSSV: 24110320) — Tổng: 8.5 giờ

| Ngày | Nội dung công việc | Giờ | Dịch vụ AWS / Tài nguyên | Link minh chứng |
| :-: | :--- | :-: | :--- | :--- |
| 29/12 | Rà soát toàn bộ hạ tầng đang chạy và cập nhật sơ đồ kiến trúc `Architecture.drawio` / `Architecture.drawio.png` khớp 100% thực tế triển khai (`us-east-1`, VPC `10.0.0.0/16`, 4 subnets, 2 Gateway Endpoints S3/DynamoDB, SGs, `LabRole`/`LabInstanceProfile`, S3 Frontend Static Website, EB `HTTP:80 → Nginx → :5000`, RDS PostgreSQL `18.3` private, S3 Video `HTTPS + SSL-only`, SSM `SecureString`, CloudWatch + SNS). | 2.5h | Draw.io, AWS Architecture | [`Architecture.drawio`](./evidence/Architecture.drawio) · [`Architecture.drawio.png`](./evidence/Architecture.drawio.png) *(cập nhật bản Tuần 4)* |
| 29/12 | Chuẩn bị dữ liệu mẫu & môi trường quay demo (tài khoản `INSTRUCTOR`/`STUDENT`, khóa `PUBLISHED` có video nhẹ `faststart`, khóa `DRAFT` thiếu video, bật Cloudflare `1.1.1.1` ổn định luồng S3 `us-east-1`), quay và dựng video demo 5–7 phút theo kịch bản `demo-script-week4.md` (giới thiệu kiến trúc, chặn publish & Direct-to-S3 `PUT`, phát `206` & S3 `403`, SSM/CloudWatch/Cost Explorer). | 3.5h | Frontend S3, Elastic Beanstalk, S3, DynamoDB, CloudWatch, Cost Explorer | [Video Demo 5–7 phút (Google Drive)](https://drive.google.com/drive/folders/1Hz0GtkLeGkLL22Ltu6HWnBIoLOwoTQPT) |
| 29/12 | Rà soát nội dung báo cáo cuối kỳ (đối chiếu ảnh minh chứng Tuần 1–4, bảng chi phí, mục giới hạn AWS Academy Learner Lab & hướng mở rộng CloudFront/MediaConvert/Multi-AZ) và kiểm tra checklist bàn giao trước khi nộp. | 2.5h | Tài liệu & Báo cáo cuối kỳ | |
| | **Tổng cộng** | **8.5h** | | |
