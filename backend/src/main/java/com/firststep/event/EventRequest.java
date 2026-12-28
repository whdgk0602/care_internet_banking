package com.firststep.event;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * One anonymous guide event. Any field not declared here is collected and rejected,
 * so personal data (e.g. an invite name) can never be stored by accident.
 */
public class EventRequest {

    @NotNull public UUID sessionId;
    @NotNull public UUID runId;
    @NotBlank @Size(max = 50) public String scenarioId;
    @NotBlank @Size(max = 50) public String appId;
    @NotNull public GuideMode mode;
    @NotNull public EventType type;
    @Size(max = 50) public String intentKey;
    public Answer answer;
    @Size(max = 40) public String detail;
    @NotNull public Instant clientTs;

    @JsonIgnore
    private final Map<String, Object> unknownFields = new LinkedHashMap<>();

    @JsonAnySetter
    public void collectUnknown(String name, Object value) {
        unknownFields.put(name, value);
    }

    @JsonIgnore
    @AssertTrue(message = "unknown fields are not allowed")
    public boolean isFreeOfUnknownFields() {
        return unknownFields.isEmpty();
    }

    /** Same rule as captured screens: three or more digits in a row never reach the server. */
    private static final java.util.regex.Pattern DIGIT_RUN = java.util.regex.Pattern.compile("\\d[\\d,.\\-]*\\d[\\d,.\\-]*\\d");
    private static final java.util.Set<String> PICK_METHODS = java.util.Set.of("button", "keyword", "ai");

    /**
     * detail is only for menu finding: nav_started says how the destination was picked, nav_off_path
     * names the screen the person wandered into (no digit runs), nav_arrived counts taps. Nothing else.
     */
    @JsonIgnore
    @AssertTrue(message = "detail does not fit this event type")
    public boolean isDetailConsistent() {
        if (type == null) {
            return true;
        }
        return switch (type) {
            case NAV_STARTED -> detail != null && PICK_METHODS.contains(detail);
            case NAV_OFF_PATH -> detail != null && !detail.isBlank() && detail.length() <= 40 && !DIGIT_RUN.matcher(detail).find();
            case NAV_ARRIVED -> detail != null && detail.matches("\\d{1,3}");
            default -> detail == null;
        };
    }

    @JsonIgnore
    @AssertTrue(message = "answer is only allowed on intent_answer, and required there")
    public boolean isAnswerConsistent() {
        return (type == EventType.INTENT_ANSWER) == (answer != null);
    }
}
