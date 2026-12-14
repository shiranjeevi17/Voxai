package com.voxai;

import com.voxai.auth.AuthDtos.LoginRequest;
import com.voxai.auth.AuthService;
import com.voxai.common.ApiException;
import com.voxai.config.AppProperties;
import com.voxai.config.JwtService;
import com.voxai.domain.*;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuthServiceTest {
    private final UserRepository users = mock(UserRepository.class);
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final AppProperties props = new AppProperties(new AppProperties.Jwt("x".repeat(40), 15, 7), null, null, null);
    private final AuthService service = new AuthService(users, mock(RoleRepository.class), mock(RefreshTokenRepository.class), encoder, new JwtService(props), props);

    @Test
    void wrongPasswordIsRejectedWithGenericMessage() {
        User u = new User(); u.setEmail("a@b.com"); u.setPasswordHash(encoder.encode("correct-horse"));
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(u));
        ApiException e = assertThrows(ApiException.class, () -> service.login(new LoginRequest("a@b.com", "wrong")));
        assertEquals("Invalid email or password", e.getMessage());
    }

    @Test
    void disabledAccountCannotLogIn() {
        User u = new User(); u.setEmail("a@b.com"); u.setEnabled(false); u.setPasswordHash(encoder.encode("correct-horse"));
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(u));
        assertThrows(ApiException.class, () -> service.login(new LoginRequest("a@b.com", "correct-horse")));
    }
}
