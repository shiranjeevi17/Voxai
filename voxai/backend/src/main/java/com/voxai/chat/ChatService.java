package com.voxai.chat;

import com.voxai.chat.ChatDtos.*;
import com.voxai.chat.LlmProvider.ChatTurn;
import com.voxai.common.ApiException;
import com.voxai.config.AppProperties;
import com.voxai.domain.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CancellationException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class ChatService {
    private static final Logger log = LoggerFactory.getLogger(ChatService.class);
    private final ConversationRepository conversations;
    private final MessageRepository messages;
    private final LlmProvider llm;
    private final int historyLimit;
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public ChatService(ConversationRepository conversations, MessageRepository messages, LlmProvider llm, AppProperties props) {
        this.conversations = conversations; this.messages = messages; this.llm = llm; this.historyLimit = props.llm().historyLimit();
    }

    /** Every lookup is scoped by user id, so one user can never read or modify another user's data. */
    public Conversation owned(User user, Long id) {
        return conversations.findByIdAndUserId(id, user.getId()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Conversation not found"));
    }

    public org.springframework.data.domain.Page<ConversationDto> list(User user, String q, int page, int size) {
        return conversations.findByUserIdAndTitleContainingIgnoreCaseOrderByUpdatedAtDesc(
                user.getId(), q == null ? "" : q, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))).map(ConversationDto::of);
    }

    public ConversationDto create(User user, String title) {
        Conversation c = new Conversation();
        c.setUser(user);
        c.setTitle(title == null || title.isBlank() ? "New chat" : title.trim());
        return ConversationDto.of(conversations.save(c));
    }

    public ConversationDto rename(User user, Long id, String title) {
        Conversation c = owned(user, id);
        c.setTitle(title.trim());
        return ConversationDto.of(conversations.save(c));
    }

    public void delete(User user, Long id) { conversations.delete(owned(user, id)); }

    public List<MessageDto> history(User user, Long id) {
        owned(user, id);
        return messages.findByConversationIdOrderByCreatedAtAscIdAsc(id).stream().map(MessageDto::of).toList();
    }

    public void deleteMessage(User user, Long convId, Long messageId) {
        owned(user, convId);
        messages.delete(messages.findByIdAndConversationId(messageId, convId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Message not found")));
    }

    @Transactional
    protected List<ChatTurn> prepare(Conversation c, StreamRequest req) {
        if (req.regenerate()) {
            messages.findFirstByConversationIdOrderByIdDesc(c.getId())
                    .filter(m -> m.getRole().equals("assistant")).ifPresent(messages::delete);
        } else {
            if (req.content() == null || req.content().isBlank()) throw new ApiException(HttpStatus.BAD_REQUEST, "Message is empty");
            Message m = new Message();
            m.setConversation(c); m.setRole("user"); m.setContent(req.content().trim());
            messages.save(m);
            if (c.getTitle().equals("New chat")) {
                String t = req.content().trim();
                c.setTitle(t.length() > 50 ? t.substring(0, 50) + "…" : t);
            }
            conversations.save(c);   // bumps updated_at
        }
        List<Message> all = messages.findByConversationIdOrderByCreatedAtAscIdAsc(c.getId());
        return all.subList(Math.max(0, all.size() - historyLimit), all.size()).stream()
                .map(m -> new ChatTurn(m.getRole(), m.getContent())).toList();
    }

    public SseEmitter stream(User user, Long convId, StreamRequest req) {
        Conversation c = owned(user, convId);
        SseEmitter emitter = new SseEmitter(300_000L);
        if (!llm.isConfigured()) {
            send(emitter, "error", Map.of("code", "LLM_NOT_CONFIGURED",
                    "message", "No AI provider is configured. Set LLM_API_KEY (and optionally LLM_BASE_URL, LLM_MODEL) on the backend."));
            emitter.complete();
            return emitter;
        }
        List<ChatTurn> turns = prepare(c, req);
        AtomicBoolean cancelled = new AtomicBoolean(false);
        emitter.onCompletion(() -> cancelled.set(true));
        emitter.onTimeout(() -> cancelled.set(true));
        emitter.onError(e -> cancelled.set(true));

        executor.submit(() -> {
            StringBuilder reply = new StringBuilder();
            try {
                llm.streamChat(turns, delta -> {
                    if (cancelled.get()) throw new CancellationException();
                    reply.append(delta);
                    if (!send(emitter, "delta", Map.of("t", delta))) { cancelled.set(true); throw new CancellationException(); }
                });
                Long id = saveReply(c, reply.toString());
                send(emitter, "done", Map.of("id", id == null ? 0 : id));
                emitter.complete();
            } catch (CancellationException stopped) {
                saveReply(c, reply.toString());   // keep what was generated before the user pressed stop
            } catch (Exception e) {
                log.warn("Streaming failed: {}", e.toString());
                saveReply(c, reply.toString());
                send(emitter, "error", Map.of("code", "LLM_ERROR", "message", "The AI provider request failed. Check the model, key and base URL, then retry."));
                emitter.complete();
            }
        });
        return emitter;
    }

    private Long saveReply(Conversation c, String text) {
        if (text.isBlank()) return null;
        Message m = new Message();
        m.setConversation(c); m.setRole("assistant"); m.setContent(text);
        return messages.save(m).getId();
    }

    private boolean send(SseEmitter emitter, String name, Map<String, ?> data) {
        try {
            emitter.send(SseEmitter.event().name(name).data(data, MediaType.APPLICATION_JSON));
            return true;
        } catch (IOException | IllegalStateException e) { return false; }
    }
}
