package com.firststep.screen;

import java.util.List;

/** What one screen offers: its title and its elements. Never values or digit runs. */
public record ScreenSnapshot(String title, List<SnapshotElement> elements) {
}
