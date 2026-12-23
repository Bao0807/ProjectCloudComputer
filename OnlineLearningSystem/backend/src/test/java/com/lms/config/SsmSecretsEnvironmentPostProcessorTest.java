package com.lms.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.logging.DeferredLogs;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

class SsmSecretsEnvironmentPostProcessorTest {

    @Test
    void skipsWhenAwsProfileIsNotActive() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("local");
        SsmSecretsEnvironmentPostProcessor processor = new SsmSecretsEnvironmentPostProcessor(new DeferredLogs());

        processor.postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getPropertySources().contains(SsmSecretsEnvironmentPostProcessor.PROPERTY_SOURCE_NAME)).isFalse();
    }

    @Test
    void skipsWhenSsmExplicitlyDisabled() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("aws");
        env.setProperty("SSM_ENABLED", "false");
        SsmSecretsEnvironmentPostProcessor processor = new SsmSecretsEnvironmentPostProcessor(new DeferredLogs());

        processor.postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getPropertySources().contains(SsmSecretsEnvironmentPostProcessor.PROPERTY_SOURCE_NAME)).isFalse();
    }
}
