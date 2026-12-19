package com.firststep.event;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class EventController {

    static final int MAX_BATCH = 50;

    private final GuideEventRepository repository;
    private final Validator validator;

    public EventController(GuideEventRepository repository, Validator validator) {
        this.repository = repository;
        this.validator = validator;
    }

    @PostMapping("/api/events")
    @Transactional
    public ResponseEntity<Map<String, Object>> ingest(@RequestBody List<EventRequest> events) {
        if (events == null || events.isEmpty() || events.size() > MAX_BATCH) {
            return ResponseEntity.badRequest().body(Map.of("error", "batch must contain 1-" + MAX_BATCH + " events"));
        }
        if (events.stream().anyMatch(Objects::isNull)) {
            return ResponseEntity.badRequest().body(Map.of("error", "batch must not contain null events"));
        }
        for (int i = 0; i < events.size(); i++) {
            var violations = validator.validate(events.get(i));
            if (!violations.isEmpty()) {
                List<String> messages = violations.stream().map(ConstraintViolation::getMessage).sorted().toList();
                return ResponseEntity.badRequest().body(Map.of("error", "event " + i + " invalid", "details", messages));
            }
        }
        Instant now = Instant.now();
        repository.saveAll(events.stream().map(e -> GuideEvent.from(e, now)).toList());
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of("accepted", events.size()));
    }
}
