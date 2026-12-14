package com.voxai.config;

import com.voxai.domain.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD env vars (skipped when unset or already present). */
@Component
public class AdminBootstrap implements CommandLineRunner {
    private final AppProperties props;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;

    public AdminBootstrap(AppProperties props, UserRepository users, RoleRepository roles, PasswordEncoder encoder) {
        this.props = props; this.users = users; this.roles = roles; this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        String email = props.admin().email();
        String pw = props.admin().password();
        if (email == null || email.isBlank() || pw == null || pw.length() < 8) return;
        email = email.trim().toLowerCase();
        if (users.existsByEmail(email)) return;
        User u = new User();
        u.setEmail(email);
        u.setDisplayName("Administrator");
        u.setPasswordHash(encoder.encode(pw));
        u.getRoles().add(roles.findByName("ROLE_USER").orElseThrow());
        u.getRoles().add(roles.findByName("ROLE_ADMIN").orElseThrow());
        users.save(u);
    }
}
