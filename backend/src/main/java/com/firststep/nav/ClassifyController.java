package com.firststep.nav;

import java.util.Collections;
import java.util.Map;

import com.firststep.ai.AiUnavailableException;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public: sorts a spoken sentence into a destination when the keyword list could not. The sentence
 * is masked before the AI sees it and is never logged or stored. Every "no" is { destination: null },
 * so the screen always falls back to the big buttons.
 */
@RestController
public class ClassifyController {

    private static final Logger log = LoggerFactory.getLogger(ClassifyController.class);

    static final int MAX_LENGTH = 100;

    public record ClassifyRequest(String text) { }

    private final DestinationClassifier classifier;
    private final RateLimiter limiter;

    public ClassifyController(DestinationClassifier classifier, RateLimiter limiter) {
        this.classifier = classifier;
        this.limiter = limiter;
    }

    @PostMapping("/api/destinations/classify")
    public ResponseEntity<Map<String, String>> classify(@RequestBody(required = false) ClassifyRequest request,
                                                        HttpServletRequest http) {
        String text = request == null || request.text() == null ? "" : request.text().strip();
        if (text.isEmpty() || text.length() > MAX_LENGTH) {
            return ResponseEntity.badRequest().body(Map.of("error", "1~" + MAX_LENGTH + "자로 보내 주세요"));
        }
        if (!limiter.tryAcquire(clientIp(http))) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(destination(null));
        }
        String key;
        try {
            key = Destinations.find(String.valueOf(classifier.classify(NavPrompt.mask(text)))).map(Destination::key).orElse(null);
        } catch (AiUnavailableException e) {
            log.warn("Classify AI unavailable: {}", e.getMessage());
            key = null;
        }
        return ResponseEntity.ok(destination(key));
    }

    /** A map that can hold null, so the JSON says "destination": null rather than leaving it out. */
    private static Map<String, String> destination(String key) {
        return Collections.singletonMap("destination", key);
    }

    /** Render puts the caller first in X-Forwarded-For; without it, the socket address. */
    private static String clientIp(HttpServletRequest http) {
        String forwarded = http.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].strip();
        }
        return http.getRemoteAddr();
    }
}
