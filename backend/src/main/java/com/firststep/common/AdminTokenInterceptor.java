package com.firststep.common;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Requires X-Admin-Token on handlers marked @AdminOnly. It runs after Spring has routed the
 * request to a handler, so the check follows the handler, not the URL text: ";params" or
 * "%xx" in the path cannot slip past it (review finding C1).
 */
@Component
public class AdminTokenInterceptor implements HandlerInterceptor {

    private final byte[] adminToken;

    public AdminTokenInterceptor(@Value("${app.admin-token:}") String adminToken, Environment environment) {
        AdminTokenSettings.check(adminToken, Arrays.asList(environment.getActiveProfiles()));
        this.adminToken = adminToken.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if (!(handler instanceof HandlerMethod method) || !isAdminOnly(method)) {
            return true;
        }
        String given = request.getHeader("X-Admin-Token");
        if (given != null && MessageDigest.isEqual(adminToken, given.getBytes(StandardCharsets.UTF_8))) {
            return true;
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.getWriter().write("{\"error\":\"unauthorized\"}");
        return false;
    }

    private static boolean isAdminOnly(HandlerMethod method) {
        return method.hasMethodAnnotation(AdminOnly.class) || method.getBeanType().isAnnotationPresent(AdminOnly.class);
    }
}
