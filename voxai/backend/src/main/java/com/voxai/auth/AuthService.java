package com.voxai.auth;

import com.voxai.auth.AuthDtos.*;
import com.voxai.common.ApiException;
import com.voxai.config.AppProperties;
import com.voxai.config.JwtService;
import com.voxai.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class AuthService {
    private final UserRepository users;
    private final RoleRepository roles;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final AppProperties props;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserRepository users, RoleRepository roles, RefreshTokenRepository refreshTokens,
                       PasswordEncoder encoder, JwtService jwt, AppProperties props) {
        this.users = users; this.roles = roles; this.refreshTokens = refreshTokens;
        this.encoder = encoder; this.jwt = jwt; this.props = props;
    }

    @Transactional
    public AuthResponse register(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        User u = new User();
        u.setEmail(email);
        u.setDisplayName(r.displayName().trim());
        u.setPasswordHash(encoder.encode(r.password()));
        u.getRoles().add(roles.findByName("ROLE_USER").orElseThrow());
        return issue(users.save(u));
    }

    @Transactional
    public AuthResponse login(LoginRequest r) {
        User u = users.findByEmail(r.email().trim().toLowerCase()).orElse(null);
        // Same message for unknown email, wrong password and disabled account: no account enumeration.
        if (u == null || !u.isEnabled() || !encoder.matches(r.password(), u.getPasswordHash()))
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        return issue(u);
    }

    /** Refresh-token rotation: the presented token is revoked and a new pair is issued. */
    @Transactional
    public AuthResponse refresh(String rawToken) {
        RefreshToken t = refreshTokens.findByTokenHash(hash(rawToken))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Session expired"));
        if (t.isRevoked() || t.getExpiresAt().isBefore(Instant.now()) || !t.getUser().isEnabled())
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Session expired");
        t.setRevoked(true);
        return issue(t.getUser());
    }

    @Transactional
    public void logout(String rawToken) {
        refreshTokens.findByTokenHash(hash(rawToken)).ifPresent(t -> t.setRevoked(true));
    }

    private AuthResponse issue(User u) {
        byte[] bytes = new byte[48];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        RefreshToken t = new RefreshToken();
        t.setUser(u);
        t.setTokenHash(hash(raw));
        t.setExpiresAt(Instant.now().plus(props.jwt().refreshTtlDays(), ChronoUnit.DAYS));
        refreshTokens.save(t);
        return new AuthResponse(jwt.createAccessToken(u), raw, UserDto.of(u));
    }

    static String hash(String raw) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
