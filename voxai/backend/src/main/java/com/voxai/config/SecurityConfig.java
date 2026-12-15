package com.voxai.config;

import com.voxai.domain.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.http.HttpMethod;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
SecurityFilterChain chain(
        HttpSecurity http,
        JwtService jwt,
        UserRepository users,
        @Qualifier("corsConfigurationSource")
CorsConfigurationSource corsSource
) throws Exception {

    http
        .cors(cors -> cors.configurationSource(corsSource))
        .csrf(AbstractHttpConfigurer::disable)
        .sessionManagement(s ->
            s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .exceptionHandling(e ->
            e.authenticationEntryPoint(
                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
        .authorizeHttpRequests(a -> a
            .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
            .requestMatchers(
                "/api/auth/**",
                "/api/health",
                "/v3/api-docs/**",
                "/swagger-ui/**",
                "/swagger-ui.html"
            ).permitAll()
            .requestMatchers("/api/admin/**").hasAuthority("ROLE_ADMIN")
            .anyRequest().authenticated()
        )
        .addFilterBefore(
            new RateLimitFilter(),
            UsernamePasswordAuthenticationFilter.class)
        .addFilterBefore(
            new JwtAuthFilter(jwt, users),
            UsernamePasswordAuthenticationFilter.class);

    return http.build();
}

    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
@Bean
CorsConfigurationSource corsConfigurationSource(AppProperties props) {

    CorsConfiguration c = new CorsConfiguration();

    c.setAllowedOrigins(
        Arrays.stream(props.cors().allowedOrigins().split(","))
            .map(String::trim)
            .toList()
    );

    c.setAllowedMethods(
        List.of("GET", "POST", "PUT", "PATCH",
                "DELETE", "OPTIONS")
    );

    c.setAllowedHeaders(List.of("*"));
    c.setAllowCredentials(false);
    c.setMaxAge(3600L);

    UrlBasedCorsConfigurationSource source =
        new UrlBasedCorsConfigurationSource();

    source.registerCorsConfiguration("/api/**", c);

    return source;
}
}
