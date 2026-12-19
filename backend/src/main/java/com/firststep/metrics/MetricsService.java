package com.firststep.metrics;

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
