package com.firststep.mapping;

import java.util.List;
import java.util.Map;

import com.firststep.common.AdminOnly;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MappingController {

    public record CreateMappingRequest(List<MappingStep> steps, MappingSource source) { }

    public record MappingView(long id, String appId, String scenarioId, List<MappingStep> steps, MappingSource source) { }

    public record StatusView(long id, MappingStatus status) { }

    private final MappingService service;

    public MappingController(MappingService service) {
        this.service = service;
    }

    @GetMapping("/api/apps/{appId}/scenarios/{scenarioId}/mapping")
    public ResponseEntity<MappingView> approved(@PathVariable String appId, @PathVariable String scenarioId) {
        return ResponseEntity.of(service.findApproved(appId, scenarioId)
                .map(m -> new MappingView(m.getId(), m.getAppId(), m.getScenarioId(), service.stepsOf(m), m.getSource())));
    }

    @AdminOnly
    @PostMapping("/api/apps/{appId}/scenarios/{scenarioId}/mappings")
    @ResponseStatus(HttpStatus.CREATED)
    public StatusView create(@PathVariable String appId, @PathVariable String scenarioId,
                             @RequestBody CreateMappingRequest request) {
        MappingSource source = request.source() == null ? MappingSource.MANUAL : request.source();
        AppMapping mapping = service.createDraft(appId, scenarioId, request.steps(), source);
        return new StatusView(mapping.getId(), mapping.getStatus());
    }

    @AdminOnly
    @PostMapping("/api/mappings/{id}/approve")
    public StatusView approve(@PathVariable long id) {
        AppMapping mapping = service.approve(id);
        return new StatusView(mapping.getId(), mapping.getStatus());
    }

    @ExceptionHandler(InvalidMappingException.class)
    public ResponseEntity<Map<String, List<String>>> invalid(InvalidMappingException e) {
        return ResponseEntity.badRequest().body(Map.of("errors", e.getErrors()));
    }

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(NotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
    }
}
