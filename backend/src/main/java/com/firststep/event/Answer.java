package com.firststep.event;

import java.util.Arrays;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** Answer to "진짜 은행 앱에서도 해보시겠어요?" */
public enum Answer {
    YES, NOT_YET, UNSURE;

    @JsonValue
    public String wire() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static Answer fromWire(String value) {
        return Arrays.stream(values()).filter(a -> a.wire().equals(value)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown answer: " + value));
    }
}
