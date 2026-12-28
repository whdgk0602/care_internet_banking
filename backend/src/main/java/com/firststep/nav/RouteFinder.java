package com.firststep.nav;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

import com.firststep.screen.ScreenTransition;

/**
 * Finds routes on an app's captured map. A place is a screen title plus whether a popup covers it:
 * the same screen captured twice (say, with another ad showing) is one place. Popups are never part
 * of a route; the navigator handles them as they come. The route is the shortest by taps, and among
 * equals the one made of links captured first, so the same map always gives the same route.
 * Nothing here is guessed: every step is a link someone actually tapped while capturing.
 * Two kinds of captured link are left out because a person could not follow them: a back button
 * (where it leads depends on where they came from), and a button some capture of the screen did not
 * show (a search result appears only after typing, so arriving there it is not on screen).
 */
public final class RouteFinder {

    /**
     * One captured screen as the map sees it; list index = capture seq. refs are the elements it showed,
     * or null when unknown (then any captured link from it counts).
     */
    public record Screen(String title, boolean popup, Set<String> refs) {
        public Screen(String title, boolean popup) {
            this(title, popup, null);
        }
    }

    private record Place(String title, boolean popup) {
    }

    private record Edge(Place to, NavStep step) {
    }

    /** Names a back button goes by: where it leads depends on the way the person came. */
    private static final Pattern BACK = Pattern.compile("^@[a-z]+:(뒤로( 가기)?|이전( 화면)?|back)(#\\d+)?$", Pattern.CASE_INSENSITIVE);

    private RouteFinder() {
    }

    public static Optional<List<NavStep>> find(List<Screen> screens, List<ScreenTransition> links, String targetTitle) {
        Optional<Place> start = screens.stream().filter(s -> !s.popup()).findFirst().map(s -> new Place(s.title(), false));
        if (start.isEmpty()) {
            return Optional.empty();
        }
        Place target = new Place(targetTitle, false);
        if (start.get().equals(target)) {
            return Optional.of(List.of());
        }

        Map<Place, List<Set<String>>> shown = new HashMap<>();
        for (Screen s : screens) {
            if (s.refs() != null) {
                shown.computeIfAbsent(placeOf(s), k -> new ArrayList<>()).add(s.refs());
            }
        }

        Map<Place, List<Edge>> edges = new LinkedHashMap<>();
        for (ScreenTransition link : links) {
            if (link.from() < 0 || link.from() >= screens.size() || link.to() < 0 || link.to() >= screens.size()) {
                continue;
            }
            Place from = placeOf(screens.get(link.from()));
            Place to = placeOf(screens.get(link.to()));
            if (from.popup() || to.popup() || from.equals(to) || BACK.matcher(link.elementRef()).matches()) {
                continue;
            }
            if (!shown.getOrDefault(from, List.of()).stream().allMatch(refs -> refs.contains(link.elementRef()))) {
                continue;
            }
            edges.computeIfAbsent(from, k -> new ArrayList<>()).add(new Edge(to, new NavStep(from.title(), link.elementRef())));
        }

        Map<Place, Edge> cameBy = new HashMap<>();
        ArrayDeque<Place> queue = new ArrayDeque<>(List.of(start.get()));
        while (!queue.isEmpty()) {
            Place here = queue.poll();
            for (Edge edge : edges.getOrDefault(here, List.of())) {
                if (edge.to().equals(start.get()) || cameBy.containsKey(edge.to())) {
                    continue;
                }
                cameBy.put(edge.to(), new Edge(here, edge.step()));
                if (edge.to().equals(target)) {
                    return Optional.of(walkBack(cameBy, start.get(), target));
                }
                queue.add(edge.to());
            }
        }
        return Optional.empty();
    }

    private static Place placeOf(Screen s) {
        return new Place(s.title(), s.popup());
    }

    /** cameBy maps a place to (the place before it, the step taken there). */
    private static List<NavStep> walkBack(Map<Place, Edge> cameBy, Place start, Place target) {
        List<NavStep> steps = new ArrayList<>();
        for (Place at = target; !at.equals(start); at = cameBy.get(at).to()) {
            steps.add(cameBy.get(at).step());
        }
        Collections.reverse(steps);
        return steps;
    }
}
