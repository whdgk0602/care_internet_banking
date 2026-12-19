package com.firststep.screen;

import com.fasterxml.jackson.annotation.JsonInclude;

/** One element of a captured screen, by role and name only (see frontend guide/locator.ts). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SnapshotElement(String ref, String role, String name, String guideKey) {
}
