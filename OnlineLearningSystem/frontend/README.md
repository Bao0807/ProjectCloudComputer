# CloudLearn Frontend (React + TypeScript + Vite)

Frontend tách rời cho Mini LMS Backend (Spring Boot REST API), tổ chức theo kiến trúc **Feature-Based + Single Common Layer**.

## Cấu trúc thư mục

```text
src/
├── app/                     # App, AppProviders, AppLayout, ProtectedRoute
├── common/                  # Lõi dùng chung duy nhất (@common/*)
│   ├── components/
│   │   ├── ui/              # Badge, ProgressBar, Modal, ConfirmModal, FeedbackStates
│   │   ├── layout/          # Navbar, NavbarUserMenu, Footer
│   │   ├── shared/          # CourseThumbnail, VideoModal, ToastStack
│   │   └── seo/             # PageMeta (cập nhật title & description)
│   ├── constants/           # routes, apiEndpoints, status, storageKeys, config
│   ├── hooks/               # useDocumentTitle, useClickOutside, useEscapeKey
│   ├── utils/               # cn, format, video, error
│   ├── types/               # DTO 1-1 theo domain (auth, course, enrollment, progress, video, api)
│   └── styles/              # tokens.css (design tokens) + global.css
├── stores/                  # Zustand global state (@stores/*): authStore, toastStore
├── features/                # Tính năng độc lập (@features/*)
│   ├── auth/                # Đăng nhập / Đăng ký
│   ├── catalog/             # Trang chủ, tìm kiếm, danh mục, Tiếp tục học
│   ├── course-detail/       # Chi tiết khóa học, đăng ký / hủy đăng ký
│   ├── learning/            # Video player S3 Range 206, heartbeat & resume
│   ├── my-learning/         # Dashboard học viên
│   ├── instructor-studio/   # Dashboard giảng viên, S3 quota, editor & upload S3
│   └── profile/             # Cập nhật họ tên & đổi mật khẩu
├── lib/                     # Singleton core (@lib/*): apiClient, s3Uploader
├── services/                # Lớp gọi API 1-1 theo domain (@services/*), hỗ trợ VITE_USE_MOCK
└── mocks/                   # Mock data 1-1 theo domain (@mocks/*)
```

## 5 Quy tắc code bắt buộc

1. **Vị trí file duy nhất:** Dùng ở `>= 2` feature thì đặt trong `src/common/`; chỉ dùng ở 1 feature thì đặt trong `src/features/<feature>/`. Không tạo `src/components/` ở root.
2. **Không import chéo feature:** Các thư mục trong `src/features/` không import lẫn nhau. State dùng chung đi qua `src/stores/`.
3. **Giới hạn kích thước file:** `*Page.tsx` chỉ lắp ghép UI (`<= 150` dòng), component UI `<= 180` dòng. State/logic tách vào `hooks/`, UI con tách vào `components/` trong cùng feature.
4. **Không gọi `fetch`/`axios` trong `features/`:** Mọi giao tiếp Backend đi qua `src/services/` + `src/lib/apiClient.ts` để dễ map DTO và bật/tắt mock.
5. **Path alias & barrel export:** Mỗi thư mục trong `src/common/` (và các tầng chính) có `index.ts`; cấu hình alias đồng bộ giữa `tsconfig.json` và `vite.config.ts` (`@app/*`, `@common/*`, `@features/*`, `@stores/*`, `@services/*`, `@lib/*`, `@mocks/*`).

## Chạy local

Yêu cầu: Node.js 20+.

```powershell
cd OnlineLearningSystem\frontend
copy .env.example .env
npm.cmd install
npm.cmd run dev
```

Mở `http://localhost:5173`.

- **Chạy với Backend thật (mặc định):** đặt `VITE_USE_MOCK=false`, điền `VITE_API_BASE_URL` (và tùy chọn `VITE_S3_BUCKET_URL`).
- **Chạy độc lập với Mock data:** đặt `VITE_USE_MOCK=true` trong `.env`. Tài khoản mock mẫu: `instructor@demo.local` hoặc `student@demo.local`, mật khẩu `demo-password`.

## Kiểm tra & Build

```powershell
npm.cmd run typecheck
npm.cmd run build
```

## Deploy S3 Static Website (tùy chọn)

Dùng `OnlineLearningSystem/infra/scripts/deploy-frontend-s3.ps1` với 1 bucket S3 riêng (không dùng chung bucket video private):

```powershell
.\OnlineLearningSystem\infra\scripts\deploy-frontend-s3.ps1 `
  -FrontendBucketName "<ten-bucket-frontend-rieng>" `
  -ApiBaseUrl "<url-elastic-beanstalk>"
```
