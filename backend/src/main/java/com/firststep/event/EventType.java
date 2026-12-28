package com.firststep.event;

import java.util.Arrays;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum EventType {
    RUN_STARTED, STEP_STARTED, STEP_COMPLETED, WRONG_TAP, HELP_REQUESTED, SCENARIO_COMPLETED, ABANDONED, INTENT_ANSWER,
    NAV_STARTED, NAV_OFF_PATH, NAV_RECOVERED, NAV_POPUP_CLOSED, NAV_ARRIVED, NAV_ABANDONED;

    @JsonValue
    public String wire() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static EventType fromWire(String value) {
        return Arrays.stream(values()).filter(t -> t.wire().equals(value)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown event type: " + value));
    }
}
