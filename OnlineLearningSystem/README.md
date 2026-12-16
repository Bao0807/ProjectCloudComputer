# Online Learning System (Mini LMS) with Lecture Video Storage

- **Môn học:** Cloud Computing (Đợt 2 — HK1 2026–2027) · GVHD: Huỳnh Xuân Phụng
- **Nhóm thực hiện:** Trần Như Bảo & Nguyễn Chí Tài
- **AWS Region / Account:** `us-east-1` (`0886-0753-5163`, AWS Academy Learner Lab — `LabRole` / `LabInstanceProfile`)
- **Kiến trúc tách rời:** Backend **Spring Boot 3 (Java 21 REST API)** độc lập với Frontend **React SPA** (tương lai).

---

## 1. Cấu trúc thư mục

```text
OnlineLearningSystem/
├── backend/                     # Spring Boot 3.5 (Java 21, Maven, Flyway 11, AWS SDK v2)
│   ├── src/main/java/com/lms/   # auth, user, course, video (S3), enrollment, progress (DynamoDB)
│   ├── src/main/resources/
│   │   ├── application.yml      # Cấu hình chung
│   │   ├── application-local.yml# Dev local (PostgreSQL 18 Docker)
│   │   ├── application-aws.yml  # Production AWS (RDS SSL + HikariCP + port 5000)
│   │   └── db/migration/        # Flyway V1__init_schema.sql
│   ├── docker-compose.local.yml # PostgreSQL 18 local cho dev
│   └── pom.xml
├── frontend/                    # React SPA tách riêng (xem frontend/README.md)
└── docs/
    ├── api/                     # Mini-LMS.postman_collection.json (TC-01 -> TC-08)
    ├── test-tools/              # video-tester.html (test CORS S3 Upload/Stream + DynamoDB)
    ├── evidence/                # Architecture Diagram, Class Diagram, screenshots week1/week2
    └── worklog-week1.md
```

---

## 2. Hạ tầng AWS đã triển khai (`us-east-1`)

| Dịch vụ | Tài nguyên thực tế | Vai trò |
| :--- | :--- | :--- |
| **VPC & Networking** | `vpc-085df778e376bb674` (`10.0.0.0/16`), 2 Public + 2 Private Subnets, S3 & DynamoDB Gateway Endpoints (`$0`) | Cách ly RDS trong Private Subnet, tối ưu đường đi nội bộ tới S3/DynamoDB |
| **Security Groups** | `lms-sg-app` (`sg-0ab37ae034e23f660`, mở `80`), `lms-sg-rds` (`sg-0a1ee7b4292faecbf`, mở `5432` chỉ từ `lms-sg-app`) | Security Group Chaining theo nguyên tắc đặc quyền tối thiểu |
| **Elastic Beanstalk** | App `lms-backend` / Env `lms-backend-dev` (`Corretto 21 on AL2023`, `t3.micro`, `SERVER_PORT=5000`, `LabRole`/`LabInstanceProfile`) | Chạy file `lms-backend.jar` Spring Boot REST API |
| **Amazon RDS** | `lms-db-dev` (`db.t4g.micro`, PostgreSQL `18.3`, Private, Encrypted, `lmsdb`) | Lưu `users`, `courses`, `lessons`, `lecture_videos`, `enrollments` |
| **Amazon S3** | `lms-video-storage-baotai-dev` (Private, CORS cho React, Lifecycle `videos/` → `STANDARD_IA` sau 30 ngày) | Lưu trữ video bài giảng, upload/phát trực tiếp qua Presigned URL (quota ≤ 500 MB) |
| **Amazon DynamoDB** | `lms-learning-progress-dev` (`PAY_PER_REQUEST`, khóa `pk`/`sk`) | Lưu heartbeat tiến độ xem video (`pk=USER#uid`, `sk=COURSE#cid#LESSON#lid`) |
| **Amazon CloudWatch** | Log Groups `/aws/elasticbeanstalk/lms-backend-dev/...` (Retention 7 ngày) | Gom log ứng dụng & giám sát vận hành |

---

## 3. Chạy & Kiểm thử ở máy Local

### Yêu cầu môi trường
- **JDK 21** (khuyến nghị **Amazon Corretto 21** để khớp Elastic Beanstalk)
- **Maven 3.9+** (hoặc mở trực tiếp `backend/pom.xml` trong **IntelliJ IDEA**)
- **Docker Desktop** (hoặc PostgreSQL 18 cài trực tiếp)

### Bước 1: Chạy Automated Tests (không cần AWS hay Docker — dùng H2 PostgreSQL mode + Mockito)
```powershell
cd OnlineLearningSystem/backend
mvn test
```

### Bước 2: Chạy Backend kết nối PostgreSQL 18 local + AWS S3/DynamoDB thật
```powershell
cd OnlineLearningSystem/backend
docker compose -f docker-compose.local.yml up -d

# (Tùy chọn nếu test S3/DynamoDB từ máy local: nạp temporary credentials từ Learner Lab -> AWS Details)
# $env:AWS_ACCESS_KEY_ID="..."
# $env:AWS_SECRET_ACCESS_KEY="..."
# $env:AWS_SESSION_TOKEN="..."

mvn spring-boot:run
```
- Swagger UI local: `http://localhost:8080/swagger-ui.html`
- Health check: `http://localhost:8080/actuator/health`

---

## 4. Build & Deploy lên AWS Elastic Beanstalk (`lms-backend-dev`)

### Bước 1: Build file JAR
```powershell
cd OnlineLearningSystem/backend
mvn clean package
```
File đóng gói đầu ra: `OnlineLearningSystem/backend/target/lms-backend.jar`.

### Bước 2: Upload & Deploy lên Elastic Beanstalk
- **Cách 1 (AWS Console — nhanh nhất):**
  1. Mở **AWS Console → Elastic Beanstalk → `lms-backend` → `lms-backend-dev`**.
  2. Bấm **Upload and deploy** → chọn file `OnlineLearningSystem/backend/target/lms-backend.jar` → đặt Version label (vd `v1.0.0-week2`) → bấm **Deploy**.
  3. Chờ ~1–2 phút đến khi trạng thái về **Green**.

- **Cách 2 (AWS CLI / CloudShell):**
  ```bash
  aws s3 cp lms-backend.jar s3://elasticbeanstalk-us-east-1-088607535163/lms-backend/v1.0.0.jar
  aws elasticbeanstalk create-application-version \
    --region us-east-1 --application-name lms-backend --version-label v1.0.0 \
    --source-bundle S3Bucket=elasticbeanstalk-us-east-1-088607535163,S3Key=lms-backend/v1.0.0.jar
  aws elasticbeanstalk update-environment \
    --region us-east-1 --environment-name lms-backend-dev --version-label v1.0.0
  ```

### Bước 3: Kiểm chứng sau Deploy (TC-01 → TC-08)
1. Mở trình duyệt kiểm tra:
   - Root probe: `http://lms-backend-dev.eba-54fjm5rt.us-east-1.elasticbeanstalk.com/`
   - Health & RDS check: `http://lms-backend-dev.eba-54fjm5rt.us-east-1.elasticbeanstalk.com/actuator/health` (kỳ vọng `"status":"UP"` và `"db":{"status":"UP"}`)
   - Swagger UI: `http://lms-backend-dev.eba-54fjm5rt.us-east-1.elasticbeanstalk.com/swagger-ui.html`
2. Import `docs/api/Mini-LMS.postman_collection.json` vào **Postman** và chạy tuần tự từ `TC-01` → `TC-07`.
3. Mở `docs/test-tools/video-tester.html` bằng **VS Code Live Server (`http://127.0.0.1:5500`)** để test upload video `.mp4` thật trực tiếp lên S3 (CORS), phát `<video>` (`206 Partial Content`) và đẩy heartbeat vào DynamoDB.
4. Kiểm tra **S3 Objects** (thấy file dưới `videos/course-...`), **DynamoDB Explore items** (thấy `USER#...` / `COURSE#...#LESSON#...`), và **CloudWatch Logs** (`TC-08`).

---

## 5. Dọn dẹp & Tiết kiệm Budget Learner Lab (Cleanup)

- **Tạm dừng RDS khi không dùng:**
  ```bash
  aws rds stop-db-instance --region us-east-1 --db-instance-identifier lms-db-dev
  ```
- **Dọn dẹp toàn bộ tài nguyên cuối môn (Tuần 4):**
  1. Terminate Elastic Beanstalk environment `lms-backend-dev` (tự xóa EC2, EBS, ASG).
  2. Delete RDS `lms-db-dev` (`--skip-final-snapshot`), RDS Subnet Group `lms-rds-subnet-group`.
  3. Empty & delete S3 bucket `lms-video-storage-baotai-dev`.
  4. Delete DynamoDB table `lms-learning-progress-dev`.
  5. Delete VPC Endpoints, Security Groups (`lms-sg-rds`, `lms-sg-app`), Subnets, IGW và VPC `vpc-085df778e376bb674`.
