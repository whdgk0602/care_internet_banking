package com.firststep.ai;

import java.util.List;

import com.firststep.screen.AppScreen;

/**
 * What the AI may see of a screen: its title and each element's ref, role and name. The app's own
 * guide keys are left out on purpose (they are the answer key used to score the AI).
 */
public record ScreenForAi(String title, List<Element> elements) {

    public record Element(String ref, String role, String name) { }

    public static ScreenForAi from(AppScreen screen) {
        return new ScreenForAi(screen.getTitle(),
                screen.getElements().stream().map(e -> new Element(e.ref(), e.role(), e.name())).toList());
    }
}
