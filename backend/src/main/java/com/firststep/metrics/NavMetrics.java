package com.firststep.metrics;

import java.util.Map;

/**
 * Menu finding for one destination. A run is one attempt (nav_started onwards).
 * avgOffPath: wrong turns per started run. recoveredRate: runs that came back ÷ runs that got lost
 * (null when nobody got lost). Medians are over arrived runs (null when nobody arrived).
 * byMethod: how the destination was picked (button, keyword, ai).
 */
public record NavMetrics(String destination, long started, long arrived, double avgOffPath, Double recoveredRate,
                         Double medianSeconds, Double medianTaps, Map<String, Long> byMethod) {
}
