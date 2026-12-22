package com.firststep.common;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

/**
 * CORS as the very first servlet filter. Spring MVC's own CORS support runs inside the
 * DispatcherServlet; running first guarantees every response, including a 401 from the
 * admin token check, carries CORS headers the browser needs to read it.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ApiCorsFilter extends CorsFilter {

    public ApiCorsFilter(@Value("${app.cors.allowed-origins}") String[] allowedOrigins) {
        super(source(allowedOrigins));
    }

    private static UrlBasedCorsConfigurationSource source(String[] allowedOrigins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.asList(allowedOrigins));
        config.setAllowedMethods(List.of("GET", "POST", "PUT"));
        config.setAllowedHeaders(List.of("Content-Type", "X-Admin-Token"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
