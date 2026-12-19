package com.firststep.ai;

import java.util.List;

/**
 * Outcome of one AI mapping request: the draft (or why there is none), each chosen step with the
 * AI's reason, how close it came to the hand-made mapping, and how many screens needed a new AI call.
 */
public record AiMappingResult(Long mappingId, List<AiStep> steps, List<String> errors, Accuracy accuracy,
                              int aiCalls, int cacheHits) {

    public record AiStep(String intentKey, String screen, String elementKey, String submitElementKey,
                         double confidence, String reason, boolean moneyCritical, boolean handoff) { }

    public record Accuracy(int correct, int total) { }
}
