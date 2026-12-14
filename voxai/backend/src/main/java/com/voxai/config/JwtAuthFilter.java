package com.voxai.config;

import com.voxai.domain.User;
import com.voxai.domain.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

/** Not a @Component on purpose: it is registered only inside the security filter chain. */
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwt;
    private final UserRepository users;

    public JwtAuthFilter(JwtService jwt, UserRepository users) { this.jwt = jwt; this.users = users; }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                long id = Long.parseLong(jwt.parse(header.substring(7)).getSubject());
                // Loading the user per request means disabling an account takes effect immediately.
                User user = users.findById(id).filter(User::isEnabled).orElse(null);
                if (user != null) {
                    var authorities = user.getRoles().stream().map(r -> new SimpleGrantedAuthority(r.getName())).toList();
                    SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(user, null, authorities));
                }
            } catch (Exception ignored) {
                // invalid or expired token -> request proceeds unauthenticated and gets a 401
            }
        }
        chain.doFilter(req, res);
    }
}
