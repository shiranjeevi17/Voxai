package com.voxai.chat;

import com.voxai.chat.ChatDtos.*;
import com.voxai.domain.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ChatController {
    private final ChatService chat;
    private final ConversationRepository conversations;
    private final MessageRepository messages;

    public ChatController(ChatService chat, ConversationRepository conversations, MessageRepository messages) {
        this.chat = chat; this.conversations = conversations; this.messages = messages;
    }

    @GetMapping("/conversations")
    Page<ConversationDto> list(@AuthenticationPrincipal User u, @RequestParam(required = false) String q,
                               @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "30") int size) {
        return chat.list(u, q, page, size);
    }

    @PostMapping("/conversations")
    ConversationDto create(@AuthenticationPrincipal User u, @RequestBody(required = false) Map<String, String> body) {
        return chat.create(u, body == null ? null : body.get("title"));
    }

    @PatchMapping("/conversations/{id}")
    ConversationDto rename(@AuthenticationPrincipal User u, @PathVariable Long id, @Valid @RequestBody TitleRequest r) { return chat.rename(u, id, r.title()); }

    @DeleteMapping("/conversations/{id}")
    void delete(@AuthenticationPrincipal User u, @PathVariable Long id) { chat.delete(u, id); }

    @GetMapping("/conversations/{id}/messages")
    List<MessageDto> history(@AuthenticationPrincipal User u, @PathVariable Long id) { return chat.history(u, id); }

    @DeleteMapping("/conversations/{id}/messages/{messageId}")
    void deleteMessage(@AuthenticationPrincipal User u, @PathVariable Long id, @PathVariable Long messageId) { chat.deleteMessage(u, id, messageId); }

    @PostMapping(value = "/conversations/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    SseEmitter stream(@AuthenticationPrincipal User u, @PathVariable Long id, @Valid @RequestBody StreamRequest r) { return chat.stream(u, id, r); }

    @GetMapping("/dashboard")
    Map<String, Object> dashboard(@AuthenticationPrincipal User u) {
        return Map.of(
                "totalConversations", conversations.countByUserId(u.getId()),
                "totalMessages", messages.countByConversationUserId(u.getId()),
                "recent", conversations.findTop5ByUserIdOrderByUpdatedAtDesc(u.getId()).stream().map(ConversationDto::of).toList());
    }
}
