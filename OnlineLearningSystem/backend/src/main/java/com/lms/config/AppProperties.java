package com.lms.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Jwt jwt,
        Cors cors,
        Aws aws
) {
    public record Jwt(
            String secret,
            long expirationMs
    ) {
    }

    public record Cors(
            List<String> allowedOrigins
    ) {
    }

    public record Aws(
            String region,
            S3 s3,
            DynamoDb dynamodb
    ) {
        public record S3(
                String bucketName,
                String videoPrefix,
                long uploadUrlExpirationMinutes,
                long playUrlExpirationMinutes,
                long maxVideoSizeBytes,
                long totalStorageQuotaBytes
        ) {
            public String normalizedPrefix() {
                if (videoPrefix == null || videoPrefix.isBlank()) {
                    return "videos/";
                }
                String trimmed = videoPrefix.trim();
                while (trimmed.startsWith("/")) {
                    trimmed = trimmed.substring(1);
                }
                return trimmed.endsWith("/") ? trimmed : trimmed + "/";
            }
        }

        public record DynamoDb(
                String progressTable
        ) {
        }
    }
}
