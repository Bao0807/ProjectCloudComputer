package com.lms.progress;

import com.lms.config.AppProperties;
import org.springframework.stereotype.Repository;
import software.amazon.awssdk.enhanced.dynamodb.DynamoDbEnhancedClient;
import software.amazon.awssdk.enhanced.dynamodb.DynamoDbTable;
import software.amazon.awssdk.enhanced.dynamodb.Key;
import software.amazon.awssdk.enhanced.dynamodb.TableSchema;
import software.amazon.awssdk.enhanced.dynamodb.model.QueryConditional;

import java.util.List;
import java.util.Optional;

/**
 * DynamoDB repository using GetItem and Query exclusively (zero Scan operations, zero GSI needed).
 */
@Repository
public class LearningProgressRepository {

    private final DynamoDbTable<LearningProgress> table;

    public LearningProgressRepository(DynamoDbEnhancedClient enhancedClient, AppProperties properties) {
        this.table = enhancedClient.table(
                properties.aws().dynamodb().progressTable(),
                TableSchema.fromBean(LearningProgress.class)
        );
    }

    public LearningProgress save(LearningProgress progress) {
        table.putItem(progress);
        return progress;
    }

    public Optional<LearningProgress> findByUserAndLesson(Long userId, Long courseId, Long lessonId) {
        Key key = Key.builder()
                .partitionValue(LearningProgress.buildPartitionKey(userId))
                .sortValue(LearningProgress.buildSortKey(courseId, lessonId))
                .build();
        return Optional.ofNullable(table.getItem(key));
    }

    public List<LearningProgress> findByUserAndCourse(Long userId, Long courseId) {
        Key prefixKey = Key.builder()
                .partitionValue(LearningProgress.buildPartitionKey(userId))
                .sortValue(LearningProgress.buildCourseSortPrefix(courseId))
                .build();
        QueryConditional conditional = QueryConditional.sortBeginsWith(prefixKey);
        return table.query(conditional).items().stream().toList();
    }

    public List<LearningProgress> findByUser(Long userId) {
        Key pkKey = Key.builder()
                .partitionValue(LearningProgress.buildPartitionKey(userId))
                .build();
        QueryConditional conditional = QueryConditional.keyEqualTo(pkKey);
        return table.query(conditional).items().stream().toList();
    }
}
