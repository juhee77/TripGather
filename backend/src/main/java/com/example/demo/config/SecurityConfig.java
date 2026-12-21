package com.example.demo.config;

import com.example.demo.security.JwtAuthenticationFilter;
import com.example.demo.security.oauth.CustomOAuth2UserService;
import com.example.demo.security.oauth.OAuth2AuthenticationSuccessHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final CustomOAuth2UserService customOAuth2UserService;
    private final OAuth2AuthenticationSuccessHandler oAuth2AuthenticationSuccessHandler;
    private final Environment environment;

    @org.springframework.beans.factory.annotation.Value("${app.frontend-url}")
    private String frontendUrl;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        // 개발용 주소는 로컬에서만 연다. 운영에서 localhost 를 허용해 둘 이유가 없다.
        List<String> allowedOrigins = new java.util.ArrayList<>(List.of(frontendUrl));
        if (isLocalProfile()) {
            allowedOrigins.addAll(List.of(
                "http://localhost:5173",
                "http://localhost:5174",
                "http://localhost:5175",
                "http://127.0.0.1:5173",
                "http://127.0.0.1:5174"
            ));
        }
        configuration.setAllowedOrigins(allowedOrigins);
        if (isLocalProfile()) {
            // 같은 와이파이의 휴대폰에서 http://<맥 IP>:5173 으로 열어 보기 위한 허용.
            // 사설 IP 대역(RFC1918)만 열고, 운영 프로필에서는 아예 붙지 않는다.
            configuration.setAllowedOriginPatterns(List.of(
                "http://192.168.*.*:*",
                "http://10.*.*.*:*",
                "http://172.16.*.*:*", "http://172.17.*.*:*", "http://172.18.*.*:*", "http://172.19.*.*:*",
                "http://172.20.*.*:*", "http://172.21.*.*:*", "http://172.22.*.*:*", "http://172.23.*.*:*",
                "http://172.24.*.*:*", "http://172.25.*.*:*", "http://172.26.*.*:*", "http://172.27.*.*:*",
                "http://172.28.*.*:*", "http://172.29.*.*:*", "http://172.30.*.*:*", "http://172.31.*.*:*"
            ));
        }
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        final boolean localProfile = isLocalProfile();

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> {
                // H2 콘솔은 로컬 프로필에서만 노출한다. (운영 환경 노출 시 DB 전체가 열린다)
                if (localProfile) {
                    auth.requestMatchers("/h2-console/**").permitAll();
                }
                auth
                // 인증 엔드포인트
                .requestMatchers("/api/auth/**", "/oauth2/**", "/login/**").permitAll()
                // Swagger
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html").permitAll()
                // 개발 편의: 모임/일정 읽기는 비회원도 허용
                .requestMatchers(HttpMethod.GET, "/api/gatherings/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/itineraries/**").permitAll()
                .requestMatchers("/api/users/me").authenticated()
                // 단건 프로필(호스트/크루 표시용)만 공개한다.
                // 응답은 UserResponse.publicView 라 이메일과 권한이 빠져 있다.
                .requestMatchers(HttpMethod.GET, "/api/users/*").permitAll()
                // WebSocket (핸드셰이크 허용)
                .requestMatchers("/ws-stomp/**").permitAll()
                // 로컬 업로드 정적 파일 조회 허용
                .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()
                // 나머지는 인증 필요
                .anyRequest().authenticated();
            })
            .oauth2Login(oauth2 -> oauth2
                .userInfoEndpoint(userInfo -> userInfo.userService(customOAuth2UserService))
                .successHandler(oAuth2AuthenticationSuccessHandler)
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
            .exceptionHandling(e -> e
                .authenticationEntryPoint((request, response, authException) -> {
                    response.sendError(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized");
                })
            );

        if (localProfile) {
            // H2 콘솔 iframe 허용 (로컬 전용)
            http.headers(h -> h.frameOptions(fo -> fo.sameOrigin()));
        }

        return http.build();
    }

    private boolean isLocalProfile() {
        for (String profile : environment.getActiveProfiles()) {
            if ("local".equalsIgnoreCase(profile) || "test".equalsIgnoreCase(profile)) {
                return true;
            }
        }
        return environment.getActiveProfiles().length == 0; // 프로필 미지정 시 로컬로 간주
    }
}
