package com.lms.config;

import org.apache.commons.logging.Log;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.boot.logging.DeferredLogFactory;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ssm.SsmClient;
import software.amazon.awssdk.services.ssm.model.GetParameterRequest;
import software.amazon.awssdk.services.ssm.model.GetParameterResponse;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Loads DB_PASSWORD and JWT_SECRET from AWS SSM Parameter Store (SecureString) when profile "aws" is active.
 * Falls back cleanly to environment variables if SSM is disabled, parameters do not exist yet,
 * or IAM permissions (e.g. Learner Lab LabRole) deny SSM access.
 */
public class SsmSecretsEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    static final String PROPERTY_SOURCE_NAME = "aws-ssm-secrets";
    private static final String DEFAULT_REGION = "us-east-1";
    private static final String DEFAULT_DB_PASSWORD_PARAM = "/lms/dev/db-password";
    private static final String DEFAULT_JWT_SECRET_PARAM = "/lms/dev/jwt-secret";

    private final Log log;

    public SsmSecretsEnvironmentPostProcessor(DeferredLogFactory logFactory) {
        this.log = logFactory.getLog(SsmSecretsEnvironmentPostProcessor.class);
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        if (!environment.matchesProfiles("aws")) {
            return;
        }
        String enabled = environment.getProperty("SSM_ENABLED", "true");
        if ("false".equalsIgnoreCase(enabled.trim())) {
            log.info("AWS SSM Parameter Store loading disabled (SSM_ENABLED=false).");
            return;
        }

        String region = environment.getProperty("SSM_REGION",
                environment.getProperty("AWS_REGION", DEFAULT_REGION));
        String dbPasswordParam = environment.getProperty("SSM_DB_PASSWORD_PARAM", DEFAULT_DB_PASSWORD_PARAM);
        String jwtSecretParam = environment.getProperty("SSM_JWT_SECRET_PARAM", DEFAULT_JWT_SECRET_PARAM);

        Map<String, Object> loaded = new LinkedHashMap<>();
        try (SsmClient ssmClient = SsmClient.builder()
                .region(Region.of(region))
                .credentialsProvider(DefaultCredentialsProvider.create())
                .build()) {
            loadParameter(ssmClient, dbPasswordParam, "DB_PASSWORD", loaded);
            loadParameter(ssmClient, jwtSecretParam, "JWT_SECRET", loaded);
        } catch (Exception ex) {
            log.warn("Could not initialize AWS SSM client (" + ex.getMessage() + "); falling back to environment variables.");
        }

        if (!loaded.isEmpty()) {
            environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE_NAME, loaded));
        }
    }

    private void loadParameter(SsmClient ssmClient, String paramName, String targetKey, Map<String, Object> target) {
        if (paramName == null || paramName.isBlank()) {
            return;
        }
        try {
            GetParameterResponse response = ssmClient.getParameter(GetParameterRequest.builder()
                    .name(paramName.trim())
                    .withDecryption(true)
                    .build());
            String value = response.parameter() != null ? response.parameter().value() : null;
            if (value != null && !value.isBlank()) {
                target.put(targetKey, value);
                // Log only parameter key & name — never log the decrypted secret value
                log.info("Loaded " + targetKey + " from AWS SSM Parameter Store (" + paramName.trim() + ").");
            } else {
                log.warn("SSM parameter " + paramName.trim() + " is empty; falling back to environment variable " + targetKey + ".");
            }
        } catch (Exception ex) {
            log.warn("Unable to read SSM parameter " + paramName.trim() + " (" + ex.getClass().getSimpleName()
                    + ": " + ex.getMessage() + "); falling back to environment variable " + targetKey + ".");
        }
    }

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE;
    }
}
