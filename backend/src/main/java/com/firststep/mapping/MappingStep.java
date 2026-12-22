package com.firststep.mapping;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * One intent placed on a concrete screen element of an app, in the app's own order.
 * {@code confidence} is the AI's 0-1 certainty for an AI-made step, null for a hand-made one.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record MappingStep(String intentKey, String screen, String elementKey, String submitElementKey, Double confidence) {

    /** A hand-made step: no AI confidence. */
    public MappingStep(String intentKey, String screen, String elementKey, String submitElementKey) {
        this(intentKey, screen, elementKey, submitElementKey, null);
    }
}
