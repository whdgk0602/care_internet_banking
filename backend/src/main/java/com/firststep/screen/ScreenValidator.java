package com.firststep.screen;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

/**
 * Checks captured screens before they are stored or sent to an AI. The frontend already masks
 * digit runs; the server refuses any that slip through, so no balance or account number is kept.
 */
@Component
public class ScreenValidator {

    static final int MAX_SCREENS = 60;
    static final int MAX_TRANSITIONS = 300;
    static final int MAX_ELEMENTS = 150;
    static final int MAX_TEXT = 40;
    static final int MAX_GUIDE_KEY = 50;
    static final int MAX_APP_ID = 50;
    private static final Set<String> ROLES = Set.of("button", "link", "textbox", "field");
    private static final Pattern REF = Pattern.compile("^@(button|link|textbox|field):.{0,40}(#\\d+)?$");
    private static final Pattern DIGIT_RUN = Pattern.compile("\\d[\\d,.\\-]*\\d[\\d,.\\-]*\\d");
    private static final Pattern NUMBERED = Pattern.compile("#\\d+");

    public List<String> validate(String appId, List<ScreenSnapshot> screens) {
        return validate(appId, screens, List.of());
    }

    public List<String> validate(String appId, List<ScreenSnapshot> screens, List<ScreenTransition> transitions) {
        List<String> errors = validateScreens(appId, screens);
        if (errors.isEmpty()) {
            validateTransitions(screens, transitions, errors);
        }
        return errors;
    }

    private void validateTransitions(List<ScreenSnapshot> screens, List<ScreenTransition> transitions, List<String> errors) {
        if (transitions.size() > MAX_TRANSITIONS) {
            errors.add("Send at most " + MAX_TRANSITIONS + " transitions");
            return;
        }
        int last = screens.size() - 1;
        for (int i = 0; i < transitions.size(); i++) {
            String at = "Transition " + i + ": ";
            ScreenTransition t = transitions.get(i);
            if (t == null) {
                errors.add(at + "must not be null");
            } else if (t.from() < 0 || t.from() > last || t.to() < 0 || t.to() > last) {
                errors.add(at + "from and to must be screen indexes 0-" + last);
            } else if (t.from() == t.to()) {
                errors.add(at + "must lead to another screen");
            } else if (screens.get(t.from()).elements().stream().noneMatch(e -> e.ref().equals(t.elementRef()))) {
                errors.add(at + t.elementRef() + " is not on screen " + t.from());
            }
        }
    }

    private List<String> validateScreens(String appId, List<ScreenSnapshot> screens) {
        List<String> errors = new ArrayList<>();
        if (appId == null || appId.isBlank() || appId.length() > MAX_APP_ID) {
            errors.add("appId must be 1-" + MAX_APP_ID + " characters");
        }
        if (screens == null || screens.isEmpty() || screens.size() > MAX_SCREENS) {
            errors.add("Send 1-" + MAX_SCREENS + " screens");
            return errors;
        }
        for (int i = 0; i < screens.size(); i++) {
            validateScreen(i, screens.get(i), errors);
        }
        return errors;
    }

    private void validateScreen(int i, ScreenSnapshot screen, List<String> errors) {
        String at = "Screen " + i + ": ";
        if (screen == null) {
            errors.add(at + "must not be null");
            return;
        }
        checkText(at + "title", screen.title(), errors);
        List<SnapshotElement> elements = screen.elements();
        if (elements == null || elements.isEmpty() || elements.size() > MAX_ELEMENTS) {
            errors.add(at + "needs 1-" + MAX_ELEMENTS + " elements");
            return;
        }
        for (int j = 0; j < elements.size(); j++) {
            validateElement(at + "element " + j + " ", elements.get(j), errors);
        }
    }

    private void validateElement(String at, SnapshotElement e, List<String> errors) {
        if (e == null) {
            errors.add(at + "must not be null");
            return;
        }
        if (e.role() == null || !ROLES.contains(e.role())) {
            errors.add(at + "has unknown role: " + e.role());
            return;
        }
        checkText(at + "name", e.name(), errors);
        if (e.ref() == null || !REF.matcher(e.ref()).matches() || !refMatches(e)) {
            errors.add(at + "ref must be @" + e.role() + ":" + e.name() + " (optionally #n)");
        } else if (DIGIT_RUN.matcher(e.ref()).find()) {
            errors.add(at + "ref must not contain runs of 3+ digits");
        }
        if (e.guideKey() != null && e.guideKey().length() > MAX_GUIDE_KEY) {
            errors.add(at + "guideKey is longer than " + MAX_GUIDE_KEY);
        }
    }

    private static boolean refMatches(SnapshotElement e) {
        String base = "@" + e.role() + ":" + (e.name() == null ? "" : e.name());
        return e.ref().equals(base) || (e.ref().startsWith(base) && NUMBERED.matcher(e.ref().substring(base.length())).matches());
    }

    private static void checkText(String what, String text, List<String> errors) {
        if (text == null) {
            errors.add(what + " must not be null");
        } else if (text.length() > MAX_TEXT) {
            errors.add(what + " is longer than " + MAX_TEXT);
        } else if (DIGIT_RUN.matcher(text).find()) {
            errors.add(what + " must not contain runs of 3+ digits");
        }
    }
}
