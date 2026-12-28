package com.firststep.screen;

import java.util.List;

/**
 * What one screen offers: its title and its elements. Never values or digit runs. popup is true while
 * a modal popup covers the screen (its title is then the popup's); absent means false.
 */
public record ScreenSnapshot(String title, List<SnapshotElement> elements, Boolean popup) {

    public ScreenSnapshot(String title, List<SnapshotElement> elements) {
        this(title, elements, null);
    }

    public boolean isPopup() {
        return Boolean.TRUE.equals(popup);
    }
}
