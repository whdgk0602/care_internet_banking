package com.firststep.nav;

import java.util.List;

/**
 * The way from the app's start screen to one destination. confidence and reason are the AI's about
 * the target screen, null when hand-made.
 */
public record NavRoute(String destination, String targetScreen, List<NavStep> steps, Double confidence, String reason) {
}
