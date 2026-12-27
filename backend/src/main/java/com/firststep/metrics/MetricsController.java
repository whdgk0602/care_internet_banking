package com.firststep.metrics;

import java.util.List;
import java.util.Map;

import com.firststep.common.AdminOnly;
import com.firststep.mapping.NotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MetricsController {

    private final MetricsService service;

    public MetricsController(MetricsService service) {
        this.service = service;
    }

    @AdminOnly
    @GetMapping("/api/metrics/scenarios/{scenarioId}")
    public ScenarioMetrics get(@PathVariable String scenarioId, @RequestParam String appId) {
        return service.compute(scenarioId, appId);
    }

    @AdminOnly
    @GetMapping("/api/metrics/navigation")
    public List<NavMetrics> navigation(@RequestParam String appId) {
        return service.navigation(appId);
    }

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(NotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
    }
}
