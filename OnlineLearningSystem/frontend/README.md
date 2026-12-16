# Mini LMS Frontend (React SPA — Tách riêng codebase)

Thư mục này dành cho ứng dụng **React (Vite)** phát triển tách biệt hoàn toàn với Backend Spring Boot (`../backend/`).

## 1. Contract kết nối Backend REST API

- **Base URL (AWS Dev):** `http://lms-backend-dev.eba-54fjm5rt.us-east-1.elasticbeanstalk.com`
- **Base URL (Local Dev):** `http://localhost:8080`
- **Swagger UI / OpenAPI JSON:** `<BASE_URL>/swagger-ui.html` · `<BASE_URL>/v3/api-docs`
- **Biến môi trường React dự kiến (`.env`):**
  ```env
  VITE_API_BASE_URL=http://lms-backend-dev.eba-54fjm5rt.us-east-1.elasticbeanstalk.com
  ```

## 2. Xác thực & CORS
- **Stateless JWT:** Gửi header `Authorization: Bearer <accessToken>` (lấy từ `POST /api/v1/auth/login` hoặc `/register`).
- **CORS:** Cả Spring Boot (`CORS_ALLOWED_ORIGINS`) và Amazon S3 (`lms-video-storage-baotai-dev`) đã mở sẵn cho:
  - `http://localhost:5173` (Vite)
  - `http://localhost:3000` (Create React App / Next)
  - `http://127.0.0.1:5500` (Live Server)

## 3. Luồng Direct-to-S3 Video (Không gửi file qua Backend EC2)
1. **Upload (Instructor):**
   - `POST /api/v1/lessons/{lessonId}/video/upload-url` `{ contentType, fileSizeBytes }` → nhận `uploadUrl` (hạn 15 phút).
   - `PUT <uploadUrl>` trực tiếp lên Amazon S3 với `Content-Type` khớp chính xác (không gắn header `Authorization` của JWT lên S3!).
   - `POST /api/v1/lessons/{lessonId}/video/confirm` `{ durationSec }` → Backend xác thực `HeadObject` trên S3 và bật trạng thái `READY`.
2. **Stream & Heartbeat (Student):**
   - `GET /api/v1/lessons/{lessonId}/video/play-url` → nhận `playUrl` (hạn 20 phút) + `resumeSecond` từ DynamoDB.
   - Gán `<video src={playUrl} controls />`, seek tới `resumeSecond` ở sự kiện `onLoadedMetadata`.
   - Định kỳ 10–15 giây gửi `PUT /api/v1/progress/lessons/{lessonId}` `{ watchedSeconds, durationSeconds }`.
