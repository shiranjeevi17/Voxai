package com.voxai.chat;

import com.voxai.domain.Conversation;
import com.voxai.domain.Message;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class ChatDtos {
    private ChatDtos() {}
    public record ConversationDto(Long id, String title, Instant createdAt, Instant updatedAt) {
        public static ConversationDto of(Conversation c) { return new ConversationDto(c.getId(), c.getTitle(), c.getCreatedAt(), c.getUpdatedAt()); }
    }
    public record MessageDto(Long id, String role, String content, Instant createdAt) {
        public static MessageDto of(Message m) { return new MessageDto(m.getId(), m.getRole(), m.getContent(), m.getCreatedAt()); }
    }
    public record TitleRequest(@NotBlank @Size(max = 120) String title) {}
    public record StreamRequest(@Size(max = 8000) String content, boolean regenerate) {}
}
