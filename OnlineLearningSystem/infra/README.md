# Hạ Tầng & Tự Động Hóa (CloudFormation IaC + Scripts)

Thư mục này chứa toàn bộ template AWS CloudFormation, S3 policy và script vận hành cho dự án Mini LMS (Region `us-east-1`, AWS Academy Learner Lab).

## Cấu trúc

```text
infra/
├── 01-network.yaml                  # VPC, 4 subnets, IGW, route tables, S3/DynamoDB Gateway Endpoints, SGs
├── 02-data-storage.yaml             # RDS PostgreSQL (private, encrypted), S3 video/frontend, DynamoDB
├── 03-monitoring.yaml               # SNS (2 email), 3 Log Metric Filters, 5 Alarms, CloudWatch Dashboard
├── 04-app-eb.yaml                   # Elastic Beanstalk Corretto 21 AL2023 (SingleInstance, SSM, Basic health)
├── policies/
│   └── s3-video-ssl-only-policy.json # Deny aws:SecureTransport=false cho bucket video private
└── scripts/
    ├── deploy-frontend-s3.ps1       # Build Vite (tắt mock) và đẩy dist/ lên bucket S3 frontend riêng
    ├── deploy-backend.ps1           # Build Maven .jar, upload S3 và deploy version mới lên EB
    ├── smoke-test.ps1               # Kiểm tra /, /actuator/health, headers, CORS, 400/401, S3 403
    └── toggle-rds.ps1               # Start/Stop RDS và tùy chọn hạ/nâng ASG EB để tiết kiệm chi phí
```

## Validate templates

> Trên tài khoản Learner Lab **đã có sẵn** hạ tầng VPC, RDS, S3, DynamoDB và EB từ Tuần 1–2, **chỉ chạy `validate-template`** cho `01`, `02`, `04` (không deploy chồng tránh trùng tên và phát sinh chi phí). Riêng `03-monitoring.yaml` đã được deploy thành stack `lms-monitoring-dev`.

```bash
for f in 01-network.yaml 02-data-storage.yaml 03-monitoring.yaml 04-app-eb.yaml; do
  echo "=== Validating $f ==="
  aws cloudformation validate-template --region us-east-1 --template-body "file://$f" > /dev/null && echo "OK"
done
```

## Thứ tự dựng mới trên tài khoản AWS trống

1. `01-network.yaml` → lấy `VpcId`, subnet IDs, `AppSecurityGroupId`, `RdsSecurityGroupId`.
2. `02-data-storage.yaml` → truyền subnet private + `RdsSecurityGroupId` + `DBMasterPassword` (lưu secret tương ứng vào SSM `/lms/dev/db-password` và `/lms/dev/jwt-secret`).
3. `04-app-eb.yaml` → truyền VPC/subnet/SG/RDS endpoint từ bước 1–2 (không đặt plaintext `DB_PASSWORD`/`JWT_SECRET` trong EB).
4. `03-monitoring.yaml` → truyền `AlertEmail` (và tùy chọn `AlertEmail2`), sau đó xác nhận email SNS.
5. Chạy `scripts/deploy-backend.ps1`, `scripts/deploy-frontend-s3.ps1`, và kiểm chứng bằng `scripts/smoke-test.ps1`.
