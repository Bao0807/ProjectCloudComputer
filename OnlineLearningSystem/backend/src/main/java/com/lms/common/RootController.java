package com.lms.common;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Root endpoint responding 200 OK so Elastic Beanstalk's default HTTP health probe stays Green.
 */
@RestController
public class RootController {

    @GetMapping("/")
    public ApiResponse<Map<String, String>> root() {
        return ApiResponse.ok("Online Learning System Backend API is running", Map.of(
                "service", "lms-backend",
                "status", "UP",
                "health", "/actuator/health",
                "swagger", "/swagger-ui.html"
        ));
    }
}
