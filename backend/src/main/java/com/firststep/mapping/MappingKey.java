package com.firststep.mapping;

/** The app and scenario a mapping belongs to, read without loading the entity. */
public record MappingKey(String appId, String scenarioId) {
}
