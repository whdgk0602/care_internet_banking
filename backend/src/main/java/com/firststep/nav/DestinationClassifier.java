package com.firststep.nav;

/**
 * Sorts what a person said into one of the four destinations, the last resort after the keyword list.
 * Gets only masked text. Returns a destination key or null for "I don't know"; any failure is an
 * {@link com.firststep.ai.AiUnavailableException}.
 */
public interface DestinationClassifier {

    String classify(String maskedText);
}
