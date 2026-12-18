package com.firststep.mapping;

import com.fasterxml.jackson.annotation.JsonInclude;

/** One intent placed on a concrete screen element of an app, in the app's own order. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record MappingStep(String intentKey, String screen, String elementKey, String submitElementKey) {
}
