package com.firststep.metrics;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import com.firststep.event.Answer;
import com.firststep.event.GuideEvent;
import com.firststep.event.GuideEventRepository;
import com.firststep.mapping.MappingService;
import com.firststep.mapping.MappingStep;
import com.firststep.mapping.NotFoundException;
import com.firststep.nav.Destination;
import com.firststep.nav.Destinations;
import com.firststep.scenario.Intent;
import com.firststep.scenario.Scenario;
import com.firststep.scenario.ScenarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MetricsService {

    private final GuideEventRepository events;
    private final MappingService mappings;
    private final ScenarioRepository scenarios;

    public MetricsService(GuideEventRepository events, MappingService mappings, ScenarioRepository scenarios) {
        this.events = events;
        this.mappings = mappings;
        this.scenarios = scenarios;
    }

    @Transactional(readOnly = true)
    public ScenarioMetrics compute(String scenarioId, String appId) {
        Scenario scenario = scenarios.find(scenarioId)
                .orElseThrow(() -> new NotFoundException("Unknown scenario: " + scenarioId));
        List<GuideEvent> all = events.findByScenarioIdAndAppId(scenarioId, appId);
        Map<UUID, List<GuideEvent>> byRun = all.stream().collect(Collectors.groupingBy(GuideEvent::getRunId));

        long guideCompleted = 0;
        long soloWithoutHelp = 0;
        long soloWithHelp = 0;
        for (List<GuideEvent> run : byRun.values()) {
            if (!hasType(run, "scenario_completed")) {
                continue;
            }
            if ("guide".equals(startMode(run))) {
                guideCompleted++;
            } else if (hasType(run, "help_requested") || run.stream().anyMatch(e -> "guide".equals(e.getMode()))) {
                // Going back to the guide ("가이드로 돌아가기") emits no event; it shows as guide-mode events.
                soloWithHelp++;
            } else {
                soloWithoutHelp++;
            }
        }

        List<StepMetric> steps = stepOrder(scenario, appId).stream()
                .map(key -> new StepMetric(key,
                        distinctRuns(all, "step_started", key),
                        distinctRuns(all, "step_completed", key),
                        all.stream().filter(e -> "wrong_tap".equals(e.getType()) && key.equals(e.getIntentKey())).count()))
                .toList();

        Map<String, Long> answers = new LinkedHashMap<>();
        for (Answer answer : Answer.values()) {
            answers.put(answer.wire(), all.stream()
                    .filter(e -> "intent_answer".equals(e.getType()) && answer.wire().equals(e.getAnswer())).count());
        }

        return new ScenarioMetrics(byRun.size(), guideCompleted, soloWithoutHelp, soloWithHelp, steps, answers);
    }

    /** The menu-finding scenario id, the same one the frontend sends and the AI cache uses. */
    static final String FIND_MENU = "find-menu";

    /** Menu finding per destination, in button order. */
    @Transactional(readOnly = true)
    public List<NavMetrics> navigation(String appId) {
        Map<UUID, List<GuideEvent>> byRun = events.findByScenarioIdAndAppId(FIND_MENU, appId).stream()
                .collect(Collectors.groupingBy(GuideEvent::getRunId));
        List<NavMetrics> result = new ArrayList<>();
        for (Destination d : Destinations.ALL) {
            List<List<GuideEvent>> runs = byRun.values().stream()
                    .filter(run -> run.stream().anyMatch(e -> "nav_started".equals(e.getType()) && d.key().equals(e.getIntentKey())))
                    .toList();
            long arrived = 0;
            long offPath = 0;
            long lost = 0;
            long recovered = 0;
            List<Double> seconds = new ArrayList<>();
            List<Double> taps = new ArrayList<>();
            Map<String, Long> byMethod = new LinkedHashMap<>();
            for (String method : List.of("button", "keyword", "ai")) {
                byMethod.put(method, 0L);
            }
            for (List<GuideEvent> run : runs) {
                GuideEvent start = first(run, "nav_started");
                byMethod.computeIfPresent(start.getDetail() == null ? "" : start.getDetail(), (k, v) -> v + 1);
                long wrongTurns = run.stream().filter(e -> "nav_off_path".equals(e.getType())).count();
                offPath += wrongTurns;
                if (wrongTurns > 0) {
                    lost++;
                    if (hasType(run, "nav_recovered")) {
                        recovered++;
                    }
                }
                GuideEvent end = first(run, "nav_arrived");
                if (end != null) {
                    arrived++;
                    seconds.add((double) Duration.between(start.getClientTs(), end.getClientTs()).toSeconds());
                    if (end.getDetail() != null && end.getDetail().matches("\\d{1,3}")) {
                        taps.add(Double.parseDouble(end.getDetail()));
                    }
                }
            }
            result.add(new NavMetrics(d.key(), runs.size(), arrived, runs.isEmpty() ? 0 : (double) offPath / runs.size(),
                    lost == 0 ? null : (double) recovered / lost, median(seconds), median(taps), byMethod));
        }
        return result;
    }

    private static GuideEvent first(List<GuideEvent> run, String type) {
        return run.stream().filter(e -> type.equals(e.getType())).min(Comparator.comparing(GuideEvent::getClientTs)).orElse(null);
    }

    private static Double median(List<Double> values) {
        if (values.isEmpty()) {
            return null;
        }
        List<Double> sorted = values.stream().sorted().toList();
        int mid = sorted.size() / 2;
        return sorted.size() % 2 == 1 ? sorted.get(mid) : (sorted.get(mid - 1) + sorted.get(mid)) / 2;
    }

    /** Approved mapping order if there is one, otherwise the scenario's own order. */
    private List<String> stepOrder(Scenario scenario, String appId) {
        return mappings.findApproved(appId, scenario.id())
                .map(m -> mappings.stepsOf(m).stream().map(MappingStep::intentKey).toList())
                .orElseGet(() -> scenario.stages().stream().flatMap(List::stream).map(Intent::key).toList());
    }

    /** The mode the run started in: from run_started, else the earliest event by client time. */
    private static String startMode(List<GuideEvent> run) {
        return run.stream().filter(e -> "run_started".equals(e.getType())).findFirst()
                .or(() -> run.stream().min(Comparator.comparing(GuideEvent::getClientTs)))
                .map(GuideEvent::getMode).orElse("guide");
    }

    private static boolean hasType(List<GuideEvent> run, String type) {
        return run.stream().anyMatch(e -> type.equals(e.getType()));
    }

    private static long distinctRuns(List<GuideEvent> all, String type, String intentKey) {
        Set<UUID> runs = new HashSet<>();
        for (GuideEvent e : all) {
            if (type.equals(e.getType()) && intentKey.equals(e.getIntentKey())) {
                runs.add(e.getRunId());
            }
        }
        return runs.size();
    }
}
