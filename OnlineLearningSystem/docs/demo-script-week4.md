# Kịch Bản Video Demo Tuần 4 (5–7 phút)

- **Người quay:** Nguyễn Chí Tài (`24110320`)
- **Thời lượng mục tiêu:** 6 phút (nằm trong khung 5–7 phút)
- **Định dạng:** MP4 1080p, âm thanh rõ, không để lộ mật khẩu/token/email riêng nếu không cần thiết.

---

## 1. Checklist chuẩn bị trước khi bấm quay

1. **Bật lại hạ tầng AWS (trước giờ quay ~10 phút):**
   - Vào AWS Academy → **Start Lab** (đợi đèn xanh).
   - Khởi động RDS `lms-db-dev` và nâng ASG Elastic Beanstalk về `1/1/1` (chờ RDS `available` và EB `Green`).
   - Kiểm tra nhanh bằng `smoke-test.ps1` hoặc `curl`: `/actuator/health` trả `{"status":"UP"}`.
2. **Mạng & dữ liệu mẫu:**
   - Bật **Cloudflare `1.1.1.1`** trên máy quay để stream video S3 `us-east-1` mượt (không bị nghẽn tuyến cáp VN).
   - Chuẩn bị 1 file video `.mp4` ngắn (5–15 MB, có `faststart`, thời lượng 30–60s) để upload live không mất thời gian chờ.
   - Chuẩn bị sẵn trên web:
     - **1 khóa `PUBLISHED`** đã có video `READY` (dùng cho luồng Học viên).
     - **1 khóa `DRAFT`** có 1 bài học chưa upload video (dùng demo chặn publish).
     - Tài khoản `INSTRUCTOR` và tài khoản `STUDENT` riêng (ghi sẵn ở cửa sổ phụ, tránh gõ mật khẩu thật lộ trên màn hình).
3. **Mở sẵn các tab theo đúng thứ tự:**
   1. Ảnh sơ đồ kiến trúc `OnlineLearningSystem/docs/evidence/Architecture.draw.io.png`
   2. Frontend `CloudLearn` (mở sẵn F12 → tab **Network**, lọc `Fetch/XHR` & `Media`)
   3. Tab **Elastic Beanstalk** → `lms-backend-dev` (`Green`)
   4. Tab **SSM Parameter Store** (`/lms/dev/db-password`, `/lms/dev/jwt-secret`)
   5. Tab **CloudWatch** → Dashboard `lms-dev-dashboard` và mục **Alarms**
   6. Tab **Cost Explorer** (hoặc widget Cost and usage)

---

## 2. Kịch bản chi tiết theo mốc thời gian

| Mốc thời gian | Phần trình bày | Thao tác trên màn hình | Ý chính cần nói |
| :-: | :--- | :--- | :--- |
| **0:00 – 0:45** | Giới thiệu & Kiến trúc | Mở ảnh `Architecture.draw.io.png` | Nêu tên đề tài Mini LMS, 2 thành viên (Bảo `24110161`, Tài `24110320`), Region `us-east-1`. Chỉ nhanh 3 luồng: (1) React S3 Static Website gọi API EB (Nginx → Spring Boot `:5000`), (2) dữ liệu khóa học/user ở RDS PostgreSQL `18.3` private + tiến độ ở DynamoDB, (3) video đi thẳng trình duyệt ↔ S3 private qua Presigned URL, không qua EC2. |
| **0:45 – 2:30** | Luồng Giảng viên (Upload S3 & Chặn Publish) | Đăng nhập `INSTRUCTOR` → vào Instructor Studio → mở khóa `DRAFT` thiếu video → chỉ nút Publish bị khóa/cảnh báo → upload file `.mp4` ngắn (mở F12 Network) → confirm `READY` → Publish | Nhấn mạnh quota S3 500 MB (chỉ role `INSTRUCTOR` gọi được), hệ thống chặn xuất bản khóa chưa có bài học hoặc còn bài chưa có video `READY`. Trên DevTools chỉ rõ request `PUT` đi trực tiếp tới `*.s3.us-east-1.amazonaws.com` (EC2 không gánh băng thông video). |
| **2:30 – 4:15** | Luồng Học viên (Range `206`, Private `403`, Resume) | Đăng nhập `STUDENT` → vào catalog → mở khóa `PUBLISHED` → đăng ký → phát video (chỉ F12 Network mã **`206`**) → dán URL bucket S3 gốc không chữ ký ra tab mới (hiện **`403`**) → xem một đoạn, F5/quay lại bài | Chứng minh video private hoàn toàn (không có chữ ký là `403` + ép HTTPS qua `DenyInsecureTransport`). Khi phát dùng Byte-Range `206 Partial Content`. Tiến độ lưu trên DynamoDB, không cho bấm hoàn thành giả ở bản thật (tự hoàn thành khi xem ≥ 90%, dùng thời lượng từ RDS và giữ high-water-mark). |
| **4:15 – 5:45** | Bảo mật, Giám sát & Chi phí | Lần lượt chuyển sang tab `/actuator/health`, EB Environment (`Green`), SSM Parameter Store, CloudWatch Dashboard & Alarms, Cost Explorer | Cho thấy `/actuator/health` chỉ trả `{"status":"UP"}` (không lộ `components`). Giải thích 2 secret `DB_PASSWORD` và `JWT_SECRET` nằm ở SSM `SecureString` (không để plaintext trong EB). CloudWatch gồm 3 Log Metric Filters, 5 Alarms `OK` và SNS email đã confirm. Tóm tắt chi phí (chủ yếu RDS, EC2, EIP) và cách tối ưu (Gateway Endpoints miễn phí, Lifecycle `STANDARD_IA`, tắt RDS + ASG `0/0/0` ngoài giờ demo). |
| **5:45 – 6:30** | Giới hạn Lab & Hướng phát triển | Quay lại ảnh kiến trúc hoặc README gốc | Nêu gọn các giới hạn Learner Lab (không CloudFront/MediaConvert/IAM tự tạo nên dùng Basic health và S3 HTTP cho Frontend; mạng VN bật `1.1.1.1` khi xem từ `us-east-1`). Hướng production: CloudFront + OAC + HTTPS, MediaConvert HLS, ALB + Multi-AZ. Chào kết thúc. |

