package com.firststep.nav;

/** A place menu finding can take a person: its key, button label and what the screen is for (for the AI). */
public record Destination(String key, String label, String description) {
}
