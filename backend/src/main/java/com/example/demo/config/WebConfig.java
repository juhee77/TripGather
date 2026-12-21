package com.example.demo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 로컬 업로드 파일 정적 서빙 설정.
 *
 * <p>CORS 는 여기서 다루지 않는다. SecurityConfig 의 CorsConfigurationSource 가
 * 이미 모든 경로를 맡고 있어서, 여기에 허용 목록을 하나 더 두면 두 목록을 모두
 * 통과해야 한다 — 한쪽에만 출처를 추가하면 요청이 조용히 403 으로 막힌다.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @org.springframework.beans.factory.annotation.Value("${file.upload-dir}")
    private String uploadDir;

    /**
     * 업로드 경로 설정을 빈으로 올린다. 정적 서빙을 설정하는 이 클래스가 같은 값을 쓰므로,
     * 두 곳이 어긋날 수 없도록 출처를 여기 하나로 둔다.
     */
    @Bean
    public StorageProperties storageProperties() {
        return new StorageProperties(uploadDir);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // 저장 위치와 공개 경로는 StorageProperties 한 곳에서 가져온다.
        registry.addResourceHandler(StorageProperties.PUBLIC_PATH_PREFIX + "**")
                .addResourceLocations(storageProperties().getUploadDirUri());
    }
}
