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

    @JsonIgnore
    @AssertTrue(message = "answer is only allowed on intent_answer, and required there")
    public boolean isAnswerConsistent() {
        return (type == EventType.INTENT_ANSWER) == (answer != null);
    }
}
