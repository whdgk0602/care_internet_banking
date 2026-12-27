package com.firststep.nav;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.firststep.ai.AiUnavailableException;
import com.firststep.ai.NoScreensException;
import com.firststep.common.AdminOnly;
import com.firststep.mapping.MappingSource;
import com.firststep.mapping.MappingStatus;
import com.firststep.mapping.NotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class NavMappingController {

    private static final Logger log = LoggerFactory.getLogger(NavMappingController.class);

    /** The approved routes, as the frontend's NavMapping type reads them. */
    public record NavMappingView(long id, String appId, List<NavRoute> routes, MappingSource source) { }

    /** A mapping in the admin's review list. */
    public record NavMappingSummary(long id, String appId, MappingStatus status, MappingSource source,
                                    List<NavRoute> routes, Instant createdAt) { }

    public record StatusView(long id, MappingStatus status) { }

    private final NavMappingService service;

    public NavMappingController(NavMappingService service) {
        this.service = service;
    }

    /** 201 with a draft to review, or 422 with what is missing (no draft is made). */
    @AdminOnly
    @PostMapping("/api/apps/{appId}/nav-mappings")
    public ResponseEntity<NavMappingResult> generate(@PathVariable String appId) {
        NavMappingResult result = service.generate(appId);
        return ResponseEntity.status(result.id() == null ? HttpStatus.UNPROCESSABLE_CONTENT : HttpStatus.CREATED).body(result);
    }

    @AdminOnly
    @GetMapping("/api/apps/{appId}/nav-mappings")
    public List<NavMappingSummary> list(@PathVariable String appId,
                                        @RequestParam(defaultValue = "DRAFT") MappingStatus status) {
        return service.list(appId, status).stream()
                .map(m -> new NavMappingSummary(m.getId(), m.getAppId(), m.getStatus(), m.getSource(), service.routesOf(m), m.getCreatedAt()))
                .toList();
    }

    @AdminOnly
    @PostMapping("/api/nav-mappings/{id}/approve")
    public StatusView approve(@PathVariable long id) {
        NavMapping mapping = service.approve(id);
        return new StatusView(mapping.getId(), mapping.getStatus());
    }

    /** Public: the approved routes the navigator follows, or 404 when none is approved yet. */
    @GetMapping("/api/apps/{appId}/nav-mapping")
    public ResponseEntity<NavMappingView> approved(@PathVariable String appId) {
        return ResponseEntity.of(service.findApproved(appId)
                .map(m -> new NavMappingView(m.getId(), m.getAppId(), service.routesOf(m), m.getSource())));
    }

    @ExceptionHandler(AiUnavailableException.class)
    public ResponseEntity<Map<String, String>> unavailable(AiUnavailableException e) {
        log.warn("AI unavailable: {}", e.getMessage());
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("error", "지금은 AI를 쓸 수 없어요"));
    }

    @ExceptionHandler(NoScreensException.class)
    public ResponseEntity<Map<String, String>> noScreens(NoScreensException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "화면을 먼저 수집해 주세요"));
    }

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(NotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
    }
}
