package com.lms.video;

import com.lms.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.time.Duration;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Thin S3 gateway encapsulating AWS SDK v2 S3Client & S3Presigner operations
 * (Direct-to-S3 Presigned PUT/GET URLs, HeadObject verification, DeleteObject).
 */
@Component
public class S3StorageGateway {

    private static final Logger log = LoggerFactory.getLogger(S3StorageGateway.class);

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final AppProperties properties;

    public S3StorageGateway(S3Client s3Client, S3Presigner s3Presigner, AppProperties properties) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.properties = properties;
    }

    public String getBucketName() {
        return properties.aws().s3().bucketName();
    }

    public String generatePresignedUploadUrl(String s3Key, String contentType, Duration duration) {
        PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                .bucket(getBucketName())
                .key(s3Key)
                .contentType(contentType)
                .build();

        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(duration)
                .putObjectRequest(putObjectRequest)
                .build();

        return s3Presigner.presignPutObject(presignRequest).url().toString();
    }

    public String generatePresignedPlayUrl(String s3Key, Duration duration) {
        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(getBucketName())
                .key(s3Key)
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(duration)
                .getObjectRequest(getObjectRequest)
                .build();

        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    public Optional<HeadObjectResponse> headObject(String s3Key) {
        try {
            HeadObjectResponse response = s3Client.headObject(HeadObjectRequest.builder()
                    .bucket(getBucketName())
                    .key(s3Key)
                    .build());
            return Optional.of(response);
        } catch (NoSuchKeyException ex) {
            return Optional.empty();
        } catch (S3Exception ex) {
            if (ex.statusCode() == 404) {
                return Optional.empty();
            }
            throw ex;
        }
    }

    public void deleteObjectQuietly(String s3Key) {
        if (s3Key == null || s3Key.isBlank()) {
            return;
        }
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(getBucketName())
                    .key(s3Key)
                    .build());
            log.info("Deleted S3 object: bucket={}, key={}", getBucketName(), s3Key);
        } catch (Exception ex) {
            log.warn("Failed to delete S3 object bucket={}, key={}: {}", getBucketName(), s3Key, ex.getMessage());
        }
    }

    /**
     * Defers S3 deletions until after the surrounding DB transaction commits,
     * preventing orphaned metadata or premature video loss on rollback.
     */
    public void deleteObjectsAfterCommit(String... s3Keys) {
        deleteObjectsAfterCommit(Arrays.asList(s3Keys));
    }

    public void deleteObjectsAfterCommit(Collection<String> s3Keys) {
        List<String> keysToDelete = s3Keys.stream()
                .filter(k -> k != null && !k.isBlank())
                .distinct()
                .toList();
        if (keysToDelete.isEmpty()) {
            return;
        }

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    keysToDelete.forEach(S3StorageGateway.this::deleteObjectQuietly);
                }
            });
        } else {
            keysToDelete.forEach(this::deleteObjectQuietly);
        }
    }
}
