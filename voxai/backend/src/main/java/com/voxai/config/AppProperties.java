package com.voxai.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cors cors, Admin admin, Llm llm) {
    public record Jwt(String secret, long accessTtlMinutes, long refreshTtlDays) {}
    public record Cors(String allowedOrigins) {}
    public record Admin(String email, String password) {}
    public record Llm(String baseUrl, String apiKey, String model, String systemPrompt, int historyLimit) {}
}
