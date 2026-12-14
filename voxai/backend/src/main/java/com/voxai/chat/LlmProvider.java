package com.voxai.chat;

import java.io.IOException;
import java.util.List;
import java.util.function.Consumer;

/** Provider-independent contract. Add another adapter (e.g. Anthropic, Gemini) without touching ChatService. */
public interface LlmProvider {
    record ChatTurn(String role, String content) {}

    boolean isConfigured();

    /** Streams the reply; calls onDelta for each text chunk. Throwing from onDelta aborts the upstream request. */
    void streamChat(List<ChatTurn> messages, Consumer<String> onDelta) throws IOException, InterruptedException;
}
