package com.voxai.admin;

import com.voxai.auth.AuthDtos.UserDto;
import com.voxai.common.ApiException;
import com.voxai.domain.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final UserRepository users;
    private final ConversationRepository conversations;
    private final MessageRepository messages;

    public AdminController(UserRepository users, ConversationRepository conversations, MessageRepository messages) {
        this.users = users; this.conversations = conversations; this.messages = messages;
    }

    @GetMapping("/stats")
    Map<String, Object> stats() {
        return Map.of("users", users.count(), "conversations", conversations.count(), "messages", messages.count());
    }

    @GetMapping("/users")
    Page<UserDto> users(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return users.findAll(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("id"))).map(UserDto::of);
    }

    @PutMapping("/users/{id}/enabled")
    UserDto setEnabled(@AuthenticationPrincipal User admin, @PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        if (admin.getId().equals(id)) throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot disable your own account");
        User u = users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        u.setEnabled(Boolean.TRUE.equals(body.get("enabled")));
        return UserDto.of(users.save(u));
    }
}
