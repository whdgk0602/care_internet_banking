package com.firststep.ai;

import java.util.Map;

import com.firststep.common.AdminOnly;
import com.firststep.mapping.NotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AiMappingController {

    private static final Logger log = LoggerFactory.getLogger(AiMappingController.class);

    private final AiMappingService service;

    public AiMappingController(AiMappingService service) {
        this.service = service;
    }

    /** 201 with a draft to review, or 422 with what is missing (no draft is made). */
    @AdminOnly
    @PostMapping("/api/apps/{appId}/scenarios/{scenarioId}/ai-mappings")
    public ResponseEntity<AiMappingResult> generate(@PathVariable String appId, @PathVariable String scenarioId) {
        AiMappingResult result = service.generate(appId, scenarioId);
        HttpStatus status = result.mappingId() == null ? HttpStatus.UNPROCESSABLE_CONTENT : HttpStatus.CREATED;
        return ResponseEntity.status(status).body(result);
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
