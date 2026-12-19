package com.firststep.event;

import java.util.Arrays;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum GuideMode {
    GUIDE, SOLO;

    @JsonValue
    public String wire() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static GuideMode fromWire(String value) {
        return Arrays.stream(values()).filter(m -> m.wire().equals(value)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown mode: " + value));
    }
}
