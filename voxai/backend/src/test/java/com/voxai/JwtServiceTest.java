package com.voxai;

import com.voxai.config.AppProperties;
import com.voxai.config.JwtService;
import com.voxai.domain.Role;
import com.voxai.domain.User;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {
    private static JwtService service(String secret, long ttl) {
        return new JwtService(new AppProperties(new AppProperties.Jwt(secret, ttl, 7), null, null, null));
    }

    private static User user() {
        Role r = new Role(); r.setName("ROLE_USER");
        User u = new User(); u.setId(42L); u.getRoles().add(r);
        return u;
    }

    @Test
    void roundTripKeepsSubject() {
        JwtService s = service("x".repeat(40), 15);
        assertEquals("42", s.parse(s.createAccessToken(user())).getSubject());
    }

    @Test
    void tokenSignedWithOtherKeyIsRejected() {
        String token = service("a".repeat(40), 15).createAccessToken(user());
        assertThrows(JwtException.class, () -> service("b".repeat(40), 15).parse(token));
    }
}
