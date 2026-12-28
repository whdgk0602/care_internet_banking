package com.firststep.nav;

import java.util.List;

/** What the AI said: for each destination it found, the title of the screen where that job is done. */
public record AiDestinationAnswer(List<Pick> picks) {

    public record Pick(String destination, String screenTitle, double confidence, String reason) { }
}
