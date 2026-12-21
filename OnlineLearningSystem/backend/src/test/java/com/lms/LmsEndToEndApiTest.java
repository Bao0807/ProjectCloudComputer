package com.lms;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lms.progress.LearningProgress;
import com.lms.progress.LearningProgressRepository;
import com.lms.video.S3StorageGateway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LmsEndToEndApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private S3StorageGateway s3StorageGateway;

    @MockitoBean
    private LearningProgressRepository progressRepository;

    private final Map<String, LearningProgress> inMemoryDynamo = new ConcurrentHashMap<>();

    @BeforeEach
    void setUpMocks() {
        inMemoryDynamo.clear();
        when(s3StorageGateway.getBucketName()).thenReturn("lms-video-storage-baotai-dev");
        when(s3StorageGateway.generatePresignedUploadUrl(anyString(), anyString(), any(Duration.class)))
                .thenAnswer(inv -> "https://lms-video-storage-baotai-dev.s3.amazonaws.com/" + inv.getArgument(0) + "?X-Amz-Signature=mock-put");
        when(s3StorageGateway.generatePresignedPlayUrl(anyString(), any(Duration.class)))
                .thenAnswer(inv -> "https://lms-video-storage-baotai-dev.s3.amazonaws.com/" + inv.getArgument(0) + "?X-Amz-Signature=mock-get");
        when(s3StorageGateway.headObject(anyString()))
                .thenReturn(Optional.of(HeadObjectResponse.builder().contentLength(10_485_760L).build()));

        when(progressRepository.save(any(LearningProgress.class))).thenAnswer(inv -> {
            LearningProgress item = inv.getArgument(0);
            inMemoryDynamo.put(item.getPk() + "|" + item.getSk(), item);
            return item;
        });
        when(progressRepository.findByUserAndLesson(anyLong(), anyLong(), anyLong())).thenAnswer(inv -> {
            String key = LearningProgress.buildPartitionKey(inv.getArgument(0)) + "|"
                    + LearningProgress.buildSortKey(inv.getArgument(1), inv.getArgument(2));
            return Optional.ofNullable(inMemoryDynamo.get(key));
        });
        when(progressRepository.findByUserAndCourse(anyLong(), anyLong())).thenAnswer(inv -> {
            String pk = LearningProgress.buildPartitionKey(inv.getArgument(0));
            String prefix = LearningProgress.buildCourseSortPrefix(inv.getArgument(1));
            return inMemoryDynamo.values().stream()
                    .filter(p -> pk.equals(p.getPk()) && p.getSk().startsWith(prefix))
                    .toList();
        });
        when(progressRepository.findByUser(anyLong())).thenAnswer(inv -> {
            String pk = LearningProgress.buildPartitionKey(inv.getArgument(0));
            return inMemoryDynamo.values().stream()
                    .filter(p -> pk.equals(p.getPk()))
                    .toList();
        });
    }

    @Test
    void fullMiniLmsWorkflowShouldSucceed() throws Exception {
        // 1. Health & root probe for Elastic Beanstalk (with security headers & no disk path leaked)
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist());

        // 1b. Error handling: bad path variable -> 400
        mockMvc.perform(get("/api/v1/courses/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        // 2. Register INSTRUCTOR and STUDENT
        String instructorToken = registerAndGetToken("Tran Nhu Bao", "instructor@lms.test", "Secret123", "INSTRUCTOR");
        String studentToken = registerAndGetToken("Nguyen Chi Tai", "student@lms.test", "Secret123", "STUDENT");

        // 2b. Authenticated wrong HTTP method -> 405 Method Not Allowed
        mockMvc.perform(delete("/api/v1/auth/login")
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.success").value(false));

        // 3. RBAC check: STUDENT cannot create a course
        mockMvc.perform(post("/api/v1/courses")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Unauthorized Course","description":"Should fail"}
                                """))
                .andExpect(status().isForbidden());

        // 4. INSTRUCTOR creates course, adds a lesson, publishes course
        MvcResult courseResult = mockMvc.perform(post("/api/v1/courses")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"AWS Cloud Computing","description":"Hands-on Mini LMS course"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andReturn();
        long courseId = extractId(courseResult);

        // Publishing an empty course must fail with 400 Bad Request
        mockMvc.perform(patch("/api/v1/courses/" + courseId + "/status")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"PUBLISHED"}
                                """))
                .andExpect(status().isBadRequest());

        MvcResult lessonResult = mockMvc.perform(post("/api/v1/courses/" + courseId + "/lessons")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Lesson 1 - VPC & S3 Presigned URL","orderIndex":1}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long lessonId = extractId(lessonResult);

        // Publishing a course with lessons missing READY video must fail with 400 Bad Request
        mockMvc.perform(patch("/api/v1/courses/" + courseId + "/status")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"PUBLISHED"}
                                """))
                .andExpect(status().isBadRequest());

        // 5a. Quota check: > 500 MB must be rejected with 413 Payload Too Large
        mockMvc.perform(post("/api/v1/lessons/" + lessonId + "/video/upload-url")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"contentType":"video/mp4","fileSizeBytes":600000000}
                                """))
                .andExpect(status().isPayloadTooLarge());

        // 5b. Video upload URL (must start with videos/ prefix for S3 Lifecycle rule) & confirm
        MvcResult uploadUrlResult = mockMvc.perform(post("/api/v1/lessons/" + lessonId + "/video/upload-url")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"contentType":"video/mp4","fileSizeBytes":10485760}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.httpMethod").value("PUT"))
                .andReturn();
        String s3Key = objectMapper.readTree(uploadUrlResult.getResponse().getContentAsString())
                .path("data").path("s3Key").asText();
        assertThat(s3Key).startsWith("videos/course-" + courseId + "/lesson-" + lessonId + "/");

        mockMvc.perform(post("/api/v1/lessons/" + lessonId + "/video/confirm")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"durationSec":600}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.uploadStatus").value("READY"));

        // Now all lessons have READY video -> publish succeeds
        mockMvc.perform(patch("/api/v1/courses/" + courseId + "/status")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"PUBLISHED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PUBLISHED"));

        mockMvc.perform(get("/api/v1/courses?mine=true")
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].readyVideoCount").value(1));

        // 6. Un-enrolled STUDENT cannot get play URL, cannot access quota, and cannot see internal s3Key
        mockMvc.perform(get("/api/v1/lessons/" + lessonId + "/video/play-url")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/videos/quota")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/videos/quota")
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.readyVideoCount").value(1));

        // Public & student course detail must NOT expose internal s3Key
        mockMvc.perform(get("/api/v1/courses/" + courseId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lessons[0].video.s3Key").doesNotExist());

        mockMvc.perform(get("/api/v1/courses/" + courseId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lessons[0].video.s3Key").doesNotExist());

        // Owner instructor DOES see s3Key
        mockMvc.perform(get("/api/v1/courses/" + courseId)
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lessons[0].video.s3Key").value(s3Key));

        // 6b. Safe video replacement: staging & failed confirm must keep old READY video untouched
        MvcResult replaceUrlResult = mockMvc.perform(post("/api/v1/lessons/" + lessonId + "/video/upload-url")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"contentType":"video/mp4","fileSizeBytes":20971520}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String newS3Key = objectMapper.readTree(replaceUrlResult.getResponse().getContentAsString())
                .path("data").path("s3Key").asText();
        assertThat(newS3Key).isNotEqualTo(s3Key);
        verify(s3StorageGateway, never()).deleteObjectQuietly(s3Key);

        // Wrong content-type on S3 HeadObject -> 400 and old READY video stays active
        when(s3StorageGateway.headObject(newS3Key))
                .thenReturn(Optional.of(HeadObjectResponse.builder().contentLength(20_971_520L).contentType("text/plain").build()));
        mockMvc.perform(post("/api/v1/lessons/" + lessonId + "/video/confirm")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"durationSec":700}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/courses/" + courseId)
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lessons[0].video.s3Key").value(s3Key))
                .andExpect(jsonPath("$.data.lessons[0].video.uploadStatus").value("READY"));

        // 7. STUDENT enrolls (201) and duplicate enroll returns 409 Conflict
        mockMvc.perform(post("/api/v1/courses/" + courseId + "/enroll")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        mockMvc.perform(post("/api/v1/courses/" + courseId + "/enroll")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isConflict());

        // 8. Enrolled STUDENT gets play URL
        mockMvc.perform(get("/api/v1/lessons/" + lessonId + "/video/play-url")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.resumeSecond").value(0));

        // 8b. Authoritative duration: client spoofing 1/1s must NOT mark 600s video as COMPLETED
        mockMvc.perform(put("/api/v1/progress/lessons/" + lessonId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"watchedSeconds":1,"durationSeconds":1}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.durationSeconds").value(600))
                .andExpect(jsonPath("$.data.completed").value(false));

        // 9. STUDENT sends heartbeat >= 90% -> marks lesson & course enrollment COMPLETED
        mockMvc.perform(put("/api/v1/progress/lessons/" + lessonId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"watchedSeconds":550,"durationSeconds":600}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.progressPercent").value(91.67))
                .andExpect(jsonPath("$.data.completed").value(true));

        // 9b. Replaying from the start keeps high-water-mark 91.67% (never drops to 4%)
        mockMvc.perform(put("/api/v1/progress/lessons/" + lessonId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"watchedSeconds":24,"durationSeconds":600}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.progressPercent").value(91.67))
                .andExpect(jsonPath("$.data.resumeSecond").value(24))
                .andExpect(jsonPath("$.data.completed").value(true));

        mockMvc.perform(get("/api/v1/courses/" + courseId + "/progress")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.enrollmentStatus").value("COMPLETED"))
                .andExpect(jsonPath("$.data.completionRate").value(100.0));

        // 10. Cancel and re-enroll returns accurate completedLessons from DynamoDB
        mockMvc.perform(patch("/api/v1/enrollments/" + courseId + "/cancel")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        mockMvc.perform(post("/api/v1/courses/" + courseId + "/enroll")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.completedLessons").value(1));

        // 11. Deleting video frees storage quota
        mockMvc.perform(delete("/api/v1/lessons/" + lessonId + "/video")
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/videos/quota")
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.usedBytes").value(0))
                .andExpect(jsonPath("$.data.readyVideoCount").value(0));

        // Heartbeat on lesson without READY video must be rejected with 400
        mockMvc.perform(put("/api/v1/progress/lessons/" + lessonId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"watchedSeconds":60,"durationSeconds":600}
                                """))
                .andExpect(status().isBadRequest());

        // 12. Validating orphaned DynamoDB progress after lesson deletion doesn't exceed totalLessons
        //     and re-evaluates active enrollments cleanly
        MvcResult lesson2Result = mockMvc.perform(post("/api/v1/courses/" + courseId + "/lessons")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Lesson 2 - Temporary","orderIndex":2}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long lesson2Id = extractId(lesson2Result);
        mockMvc.perform(post("/api/v1/lessons/" + lesson2Id + "/video/upload-url")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"contentType":"video/mp4","fileSizeBytes":10485760}
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/lessons/" + lesson2Id + "/video/confirm")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"durationSec":100}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.uploadStatus").value("READY"));
        mockMvc.perform(put("/api/v1/progress/lessons/" + lesson2Id)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"watchedSeconds":95,"durationSeconds":100}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.completed").value(true));

        // Add lesson 3 with no progress, then delete lesson 2 (leaving an orphan completed record in DynamoDB)
        mockMvc.perform(post("/api/v1/courses/" + courseId + "/lessons")
                        .header("Authorization", "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Lesson 3 - Remaining","orderIndex":3}
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/v1/lessons/" + lesson2Id)
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/courses/" + courseId + "/progress")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalLessons").value(2))
                .andExpect(jsonPath("$.data.completedLessons").value(1))
                .andExpect(jsonPath("$.data.completionRate").value(50.0));
    }

    private String registerAndGetToken(String fullName, String email, String password, String role) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "fullName", fullName,
                "email", email,
                "password", password,
                "role", role
        ));
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }

    private long extractId(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("id").asLong();
    }
}
