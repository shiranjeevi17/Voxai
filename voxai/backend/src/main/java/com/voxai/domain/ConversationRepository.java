package com.voxai.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {
    Page<Conversation> findByUserIdAndTitleContainingIgnoreCaseOrderByUpdatedAtDesc(Long userId, String q, Pageable p);
    Optional<Conversation> findByIdAndUserId(Long id, Long userId);
    long countByUserId(Long userId);
    List<Conversation> findTop5ByUserIdOrderByUpdatedAtDesc(Long userId);
}
