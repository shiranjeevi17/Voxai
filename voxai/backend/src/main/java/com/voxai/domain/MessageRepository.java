package com.voxai.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findByConversationIdOrderByCreatedAtAscIdAsc(Long conversationId);
    Optional<Message> findByIdAndConversationId(Long id, Long conversationId);
    Optional<Message> findFirstByConversationIdOrderByIdDesc(Long conversationId);
    long countByConversationUserId(Long userId);
}
