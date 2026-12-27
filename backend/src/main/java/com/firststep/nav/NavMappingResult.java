package com.firststep.nav;

import java.util.List;

/** id is null when something is missing: then nothing was saved and missing says why. */
public record NavMappingResult(Long id, List<NavRoute> routes, List<Missing> missing, int aiCalls, int cacheHits) {

    public record Missing(String destination, String reason) { }
}
