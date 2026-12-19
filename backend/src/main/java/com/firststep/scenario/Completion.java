package com.firststep.scenario;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record Completion(String type, String expected) {

    public boolean isValue() {
        return "value".equals(type);
    }
}
