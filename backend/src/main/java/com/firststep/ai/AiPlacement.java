package com.firststep.ai;

/** The AI's claim that an intent happens on this screen at this element, with its certainty and reason. */
public record AiPlacement(String intentKey, String elementRef, String submitElementRef, double confidence, String reason) {
}
