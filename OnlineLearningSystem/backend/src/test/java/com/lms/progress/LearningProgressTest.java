package com.lms.progress;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LearningProgressTest {

    @Test
    void shouldBuildExpectedDynamoDbKeys() {
        LearningProgress progress = new LearningProgress(42L, 10L, 105L);
        assertThat(progress.getPk()).isEqualTo("USER#42");
        assertThat(progress.getSk()).isEqualTo("COURSE#10#LESSON#105");
        assertThat(LearningProgress.buildCourseSortPrefix(10L)).isEqualTo("COURSE#10#");
    }

    @Test
    void shouldMarkCompletedAt90PercentAndRemainSticky() {
        LearningProgress progress = new LearningProgress(1L, 2L, 3L);

        progress.updatePosition(250, 600);
        assertThat(progress.getProgressPercent()).isEqualTo(41.67);
        assertThat(progress.hasCompleted()).isFalse();
        assertThat(progress.getResumeSecond()).isEqualTo(250);

        progress.updatePosition(540, 600);
        assertThat(progress.getProgressPercent()).isEqualTo(90.0);
        assertThat(progress.hasCompleted()).isTrue();

        // Rewatching from the beginning should not un-complete the lesson
        progress.updatePosition(10, 600);
        assertThat(progress.hasCompleted()).isTrue();
        assertThat(progress.getResumeSecond()).isEqualTo(10);

        // Near end of video resets resume position to 0
        progress.updatePosition(599, 600);
        assertThat(progress.getResumeSecond()).isEqualTo(0);
    }
}
