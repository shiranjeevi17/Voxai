package com.voxai.auth;

import com.voxai.domain.Role;
import com.voxai.domain.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class AuthDtos {
    private AuthDtos() {}
    public record RegisterRequest(@NotBlank @Email @Size(max = 190) String email,
                                  @NotBlank @Size(min = 2, max = 60) String displayName,
                                  @NotBlank @Size(min = 8, max = 72) String password) {}
    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}
    public record RefreshRequest(@NotBlank String refreshToken) {}
    public record UserDto(Long id, String email, String displayName, String avatarUrl, List<String> roles, boolean enabled) {
        public static UserDto of(User u) {
            return new UserDto(u.getId(), u.getEmail(), u.getDisplayName(), u.getAvatarUrl(),
                    u.getRoles().stream().map(Role::getName).sorted().toList(), u.isEnabled());
        }
    }
    public record AuthResponse(String accessToken, String refreshToken, UserDto user) {}
}
