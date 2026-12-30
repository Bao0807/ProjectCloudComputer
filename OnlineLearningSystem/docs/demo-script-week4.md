# Kịch Bản Quay Demo Tuần 4 (5–7 phút — Chỉ Thao Tác)

- **Người quay:** Nguyễn Chí Tài (`24110320`)
- **Thời lượng mục tiêu:** ~6 phút (dừng lại 2–3 giây ở mỗi màn hình kết quả quan trọng để người xem kịp nhìn rõ)
- **Định dạng:** MP4 1080p, không để lộ mật khẩu/token trên màn hình.

---

## 1. Chuẩn bị trước khi bấm quay

1. **Bật hạ tầng AWS (trước giờ quay ~10 phút):**
   - AWS Academy → **Start Lab** (đợi đèn xanh).
   - Start RDS `lms-db-dev` và nâng ASG Elastic Beanstalk về `1/1/1` (chờ RDS `available` và EB `Green`).
   - Kiểm tra nhanh `/actuator/health` trả `{"status":"UP"}`.
2. **Mạng & dữ liệu mẫu:**
   - Bật **Cloudflare `1.1.1.1`** để phát video S3 `us-east-1` mượt.
   - Chuẩn bị sẵn 1 file `.mp4` ngắn (5–15 MB, có `faststart`, dài 30–60s).
   - Chuẩn bị sẵn trên web:
     - 1 khóa `PUBLISHED` đã có video `READY`.
     - 1 khóa `DRAFT` có 1 bài học chưa upload video.
     - 1 tài khoản `INSTRUCTOR` và 1 tài khoản `STUDENT`.
3. **Mở sẵn các tab trình duyệt theo đúng thứ tự:**
   1. Ảnh sơ đồ kiến trúc `OnlineLearningSystem/docs/evidence/Architecture.draw.io.png`
   2. Frontend `CloudLearn` (mở sẵn **F12 → Network**)
   3. Tab `/actuator/health`
   4. Tab **Elastic Beanstalk → `lms-backend-dev`**
   5. Tab **SSM Parameter Store** (`/lms/dev/db-password`, `/lms/dev/jwt-secret`)
   6. Tab **CloudWatch → Dashboard `lms-dev-dashboard`** và tab **Alarms**
   7. Tab **Console Home → widget `Cost and usage`**

---

## 2. Thứ tự thao tác theo mốc thời gian

| Mốc thời gian | Phân đoạn | Thao tác trên màn hình |
| :-: | :--- | :--- |
| **0:00 – 0:45** | Sơ đồ kiến trúc | 1. Mở ảnh `Architecture.draw.io.png` toàn màn hình.<br>2. Rê chuột lần lượt qua 3 cụm: (a) Frontend S3 → EB (Nginx `:80` → Spring Boot `:5000`), (b) RDS PostgreSQL `18.3` private + DynamoDB, (c) S3 Video private qua Presigned URL.<br>3. Giữ khung hình 3 giây. |
| **0:45 – 2:30** | Luồng Giảng viên | 1. Chuyển sang tab `CloudLearn` → đăng nhập `INSTRUCTOR` → vào **Instructor Studio** (giữ 2 giây cho thấy thanh S3 Quota 500 MB).<br>2. Mở khóa `DRAFT` chưa có video → dừng chuột ở cảnh báo thiếu video & nút **Publish** đang bị khóa (giữ 2–3 giây).<br>3. Xóa filter Network cũ (icon thùng rác), chọn lọc **All** hoặc **Fetch/XHR** → bấm upload file `.mp4` ngắn.<br>4. Đợi upload xong, bấm vào dòng request **`PUT`** tới `*.s3.us-east-1.amazonaws.com` (mở **Headers** giữ 3 giây để thấy upload thẳng S3).<br>5. Đợi bài học chuyển trạng thái **`READY`** → bấm **Publish** khóa học → quay lại trang Catalog xác nhận khóa vừa xuất hiện. |
| **2:30 – 4:15** | Luồng Học viên | 1. Đăng xuất → đăng nhập `STUDENT` → vào Catalog → mở khóa `PUBLISHED` → bấm **Đăng ký**.<br>2. Vào bài học đầu tiên (F12 → tab **Network**, lọc **Media**) → bấm phát video.<br>3. Chờ xuất hiện request trả mã **`206`** → bấm vào xem **Status Code: `206 Partial Content`** (giữ 3 giây).<br>4. Mở tab mới, dán URL S3 bucket gốc không chữ ký (`https://lms-video-storage-baotai-dev.s3.us-east-1.amazonaws.com/`) → hiện XML **`AccessDenied` / `403`** (giữ 2–3 giây).<br>5. Quay lại tab học, tua video qua một đoạn → chờ vài giây cho heartbeat lưu → bấm **F5** tải lại trang → cho thấy video **resume đúng vị trí** và thanh % tiến độ được giữ lại. |
| **4:15 – 5:45** | Bảo mật, Giám sát & Chi phí | 1. Chuyển sang tab `/actuator/health` (giữ 2 giây thấy `{"status":"UP"}`).<br>2. Chuyển sang **Elastic Beanstalk → `lms-backend-dev`** (thấy **`Green`**) → bấm **Configuration → Updates, monitoring, and logging → Edit** → cuộn tới bảng **Environment properties** (giữ 3 giây cho thấy không còn `DB_PASSWORD`, `JWT_SECRET`).<br>3. Chuyển sang **SSM Parameter Store** (thấy `/lms/dev/db-password` và `/lms/dev/jwt-secret` kiểu `SecureString`).<br>4. Chuyển sang **CloudWatch → Dashboard `lms-dev-dashboard`** (cuộn chậm qua 6 widgets), rồi chuyển sang **Alarms** (thấy 5 Alarms **`OK`**).<br>5. Chuyển sang **Console Home → widget `Cost and usage`**, rê chuột vào cột **Dec 26** để hiện bảng chi tiết từng dịch vụ (`$11.38` / dự báo `$11.97`, giữ 3 giây). |
| **5:45 – 6:15** | Kết thúc | 1. Chuyển nhanh về **CloudShell** hoặc ảnh `e2e_smoke_test_live.png` (giữ 3 giây thấy 7/7 PASS).<br>2. Dừng quay. |

---

## 3. Sau khi quay xong

- Lưu video MP4 vào Google Drive / YouTube (Unlisted) để gắn link vào `worklog-week4.md` và báo cáo cuối kỳ.
- Dừng RDS `lms-db-dev` và hạ ASG Elastic Beanstalk về `0/0/0` để tiết kiệm credit (xóa hẳn tài nguyên chỉ thực hiện sau khi giảng viên chấm xong).
