package com.firststep.metrics;

import java.util.List;
import java.util.Map;

public record ScenarioMetrics(long runs, long guideCompleted, long soloCompletedWithoutHelp, long soloCompletedWithHelp,
                              List<StepMetric> steps, Map<String, Long> answers) {
}
