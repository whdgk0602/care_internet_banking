package com.firststep.metrics;

/** started/completed count distinct runs; wrongTaps counts every wrong tap. */
public record StepMetric(String intentKey, long started, long completed, long wrongTaps) {
}
