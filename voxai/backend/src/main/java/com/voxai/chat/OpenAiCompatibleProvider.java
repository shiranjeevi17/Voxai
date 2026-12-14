package com.voxai.chat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.voxai.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.function.Consumer;

/** Works with any server that implements POST {baseUrl}/chat/completions with SSE streaming. */
@Component
public class OpenAiCompatibleProvider implements LlmProvider {
    private static final Logger log = LoggerFactory.getLogger(OpenAiCompatibleProvider.class);
    private final AppProperties.Llm cfg;
    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public OpenAiCompatibleProvider(AppProperties props, ObjectMapper mapper) { this.cfg = props.llm(); this.mapper = mapper; }

    @Override
    public boolean isConfigured() { return cfg.apiKey() != null && !cfg.apiKey().isBlank(); }

    @Override
    public void streamChat(List<ChatTurn> turns, Consumer<String> onDelta) throws IOException, InterruptedException {
        ObjectNode body = mapper.createObjectNode();
        body.put("model", cfg.model());
        body.put("stream", true);
        ArrayNode msgs = body.putArray("messages");
        msgs.addObject().put("role", "system").put("content", cfg.systemPrompt());
        for (ChatTurn t : turns) msgs.addObject().put("role", t.role()).put("content", t.content());

        HttpRequest req = HttpRequest.newBuilder(URI.create(cfg.baseUrl().replaceAll("/+$", "") + "/chat/completions"))
                .timeout(Duration.ofMinutes(5))
                .header("Authorization", "Bearer " + cfg.apiKey())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                .build();

        HttpResponse<java.io.InputStream> res = http.send(req, HttpResponse.BodyHandlers.ofInputStream());
        try (BufferedReader in = new BufferedReader(new InputStreamReader(res.body(), StandardCharsets.UTF_8))) {
            if (res.statusCode() != 200) {
                log.warn("LLM provider returned HTTP {}: {}", res.statusCode(), in.lines().limit(5).reduce("", String::concat));
                throw new IOException("LLM provider returned HTTP " + res.statusCode());
            }
            String line;
            while ((line = in.readLine()) != null) {
                if (!line.startsWith("data:")) continue;
                String data = line.substring(5).trim();
                if (data.equals("[DONE]")) break;
                JsonNode delta = mapper.readTree(data).path("choices").path(0).path("delta").path("content");
                if (delta.isTextual() && !delta.asText().isEmpty()) onDelta.accept(delta.asText());
            }
        }
    }
}
