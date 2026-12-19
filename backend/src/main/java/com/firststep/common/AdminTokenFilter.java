package com.firststep.common;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

/** Requires X-Admin-Token on admin endpoints (mapping creation/approval, metrics). Runs after ApiCorsFilter. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class AdminTokenFilter extends OncePerRequestFilter {

    private static final AntPathMatcher MATCHER = new AntPathMatcher();

    private final byte[] adminToken;

    public AdminTokenFilter(@Value("${app.admin-token}") String adminToken) {
        this.adminToken = adminToken.getBytes(StandardCharsets.UTF_8);
    }

    static boolean isAdminRequest(String method, String path) {
        if (HttpMethod.POST.matches(method)) {
            return MATCHER.match("/api/apps/*/scenarios/*/mappings", path) || MATCHER.match("/api/mappings/**", path);
        }
        if (HttpMethod.GET.matches(method)) {
            return MATCHER.match("/api/metrics/**", path);
        }
        return false;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (isAdminRequest(request.getMethod(), request.getRequestURI())) {
            String given = request.getHeader("X-Admin-Token");
            if (given == null || !MessageDigest.isEqual(adminToken, given.getBytes(StandardCharsets.UTF_8))) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
