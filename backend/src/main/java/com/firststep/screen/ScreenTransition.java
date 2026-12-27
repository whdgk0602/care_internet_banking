package com.firststep.screen;

/** Tapping elementRef on screen `from` led to screen `to` (indexes into the captured screens, i.e. seq). */
public record ScreenTransition(int from, String elementRef, int to) {
}
