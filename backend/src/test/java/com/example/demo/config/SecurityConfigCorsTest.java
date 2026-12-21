package com.example.demo.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.cors.CorsConfiguration;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("CORS 허용 출처")
class SecurityConfigCorsTest {

    private CorsConfiguration corsFor(String... activeProfiles) {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles(activeProfiles);

        SecurityConfig config = new SecurityConfig(null, null, null, environment);
        ReflectionTestUtils.setField(config, "frontendUrl", "https://tripgather.example.com");

        return config.corsConfigurationSource()
                .getCorsConfiguration(new org.springframework.mock.web.MockHttpServletRequest());
    }

    @Test
    @DisplayName("로컬 프로필에서는 같은 와이파이의 사설 IP 에서 열 수 있다")
    void localProfile_AllowsPrivateNetworkOrigins() {
        CorsConfiguration cors = corsFor("local");

        // 휴대폰에서 http://192.168.0.5:5173 으로 접속하는 경우
        assertThat(cors.checkOrigin("http://192.168.0.5:5173")).isNotNull();
        assertThat(cors.checkOrigin("http://10.0.1.23:5173")).isNotNull();
        assertThat(cors.checkOrigin("http://172.20.3.4:5173")).isNotNull();
        assertThat(cors.checkOrigin("http://localhost:5173")).isNotNull();
    }

    @Test
    @DisplayName("로컬 프로필이어도 공인 IP 나 외부 도메인은 열지 않는다")
    void localProfile_RejectsPublicOrigins() {
        CorsConfiguration cors = corsFor("local");

        assertThat(cors.checkOrigin("http://8.8.8.8:5173")).isNull();
        assertThat(cors.checkOrigin("http://172.32.0.1:5173")).isNull();
        assertThat(cors.checkOrigin("https://evil.example.com")).isNull();
    }

    @Test
    @DisplayName("운영 프로필에서는 설정된 프론트 주소만 허용한다")
    void prodProfile_AllowsOnlyConfiguredFrontend() {
        CorsConfiguration cors = corsFor("prod");

        assertThat(cors.checkOrigin("https://tripgather.example.com")).isNotNull();
        assertThat(cors.checkOrigin("http://192.168.0.5:5173")).isNull();
        assertThat(cors.checkOrigin("http://localhost:5173")).isNull();
    }
}
