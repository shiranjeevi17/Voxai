package com.voxai.auth;

import com.voxai.auth.AuthDtos.*;
import com.voxai.domain.User;
import com.voxai.domain.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService auth;
    private final UserRepository users;

    public AuthController(AuthService auth, UserRepository users) { this.auth = auth; this.users = users; }

    @GetMapping("/health") Map<String, String> health() { return Map.of("status", "UP"); }

    @PostMapping("/auth/register") AuthResponse register(@Valid @RequestBody RegisterRequest r) { return auth.register(r); }
    @PostMapping("/auth/login") AuthResponse login(@Valid @RequestBody LoginRequest r) { return auth.login(r); }
    @PostMapping("/auth/refresh") AuthResponse refresh(@Valid @RequestBody RefreshRequest r) { return auth.refresh(r.refreshToken()); }
    @PostMapping("/auth/logout") void logout(@Valid @RequestBody RefreshRequest r) { auth.logout(r.refreshToken()); }

    @GetMapping("/users/me") UserDto me(@AuthenticationPrincipal User u) { return UserDto.of(u); }

    public record UpdateProfile(@NotBlank @Size(min = 2, max = 60) String displayName) {}

    @PutMapping("/users/me")
    UserDto update(@AuthenticationPrincipal User u, @Valid @RequestBody UpdateProfile r) {
        u.setDisplayName(r.displayName().trim());
        return UserDto.of(users.save(u));
    }
}
