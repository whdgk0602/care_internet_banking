package com.firststep.screen;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.firststep.common.AdminOnly;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScreenController {

    public record PutScreensRequest(List<ScreenSnapshot> screens, List<ScreenTransition> transitions) { }

    public record CountView(int count) { }

    public record ScreenView(int seq, String title, String screenHash, int elementCount, boolean popup, Instant capturedAt) { }

    public record ScreensView(List<ScreenView> screens, List<ScreenTransition> transitions) { }

    private final ScreenService service;

    public ScreenController(ScreenService service) {
        this.service = service;
    }

    @AdminOnly
    @PutMapping("/api/apps/{appId}/screens")
    public CountView put(@PathVariable String appId, @RequestBody PutScreensRequest request) {
        return new CountView(service.replace(appId, request == null ? null : request.screens(), request == null ? null : request.transitions()));
    }

    @AdminOnly
    @GetMapping("/api/apps/{appId}/screens")
    public ScreensView list(@PathVariable String appId) {
        return new ScreensView(service.list(appId).stream()
                .map(s -> new ScreenView(s.getSeq(), s.getTitle(), s.getScreenHash(), s.getElements().size(), s.isPopup(), s.getCapturedAt()))
                .toList(), service.transitions(appId));
    }

    @ExceptionHandler(InvalidScreensException.class)
    public ResponseEntity<Map<String, List<String>>> invalid(InvalidScreensException e) {
        return ResponseEntity.badRequest().body(Map.of("errors", e.getErrors()));
    }
}
