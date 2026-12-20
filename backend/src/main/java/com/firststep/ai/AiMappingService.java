package com.firststep.ai;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import com.firststep.mapping.AppMapping;
import com.firststep.mapping.MappingService;
import com.firststep.mapping.MappingSource;
import com.firststep.mapping.MappingStep;
import com.firststep.mapping.MappingValidator;
import com.firststep.mapping.NotFoundException;
import com.firststep.scenario.Intent;
import com.firststep.scenario.Scenario;
import com.firststep.scenario.ScenarioRepository;
import com.firststep.screen.AppScreen;
import com.firststep.screen.ScreenService;
import com.firststep.screen.SnapshotElement;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

/**
 * Turns an app's captured screens into a draft mapping with the AI's help. The AI only proposes per
 * screen; this service checks every proposal against what is really on that screen, keeps the most
 * confident one per intent, orders them, validates the whole mapping, and saves it as a draft that a
 * person must approve. Each AI answer is stored for audit and reused for an identical screen.
 */
@Service
public class AiMappingService {

    /** Same threshold as the frontend's resolveSteps: below it, a money step is handed to a person. */
    public static final double MONEY_CONFIDENCE_MIN = 0.9;

    private final MappingAi ai;
    private final ScreenService screens;
    private final ScenarioRepository scenarios;
    private final MappingService mappings;
    private final MappingValidator validator;
    private final AiDecisionRepository decisions;
    private final JsonMapper jsonMapper;

    public AiMappingService(MappingAi ai, ScreenService screens, ScenarioRepository scenarios, MappingService mappings,
                            MappingValidator validator, AiDecisionRepository decisions, JsonMapper jsonMapper) {
        this.ai = ai;
        this.screens = screens;
        this.scenarios = scenarios;
        this.mappings = mappings;
        this.validator = validator;
        this.decisions = decisions;
        this.jsonMapper = jsonMapper;
    }

    private record Candidate(String intentKey, AppScreen screen, String elementRef, String submitRef,
                             double confidence, String reason) { }

    /**
     * Not one transaction on purpose: AI calls are slow, and each answer is saved (audit, cache) as soon
     * as it arrives, even if the mapping later turns out incomplete.
     */
    public AiMappingResult generate(String appId, String scenarioId) {
        Scenario scenario = scenarios.find(scenarioId)
                .orElseThrow(() -> new NotFoundException("Unknown scenario: " + scenarioId));
        List<AppScreen> captured = screens.list(appId);
        if (captured.isEmpty()) {
            throw new NoScreensException(appId);
        }
        Map<String, Intent> intents = new HashMap<>();
        Map<String, Integer> scenarioOrder = new HashMap<>();
        for (List<Intent> stage : scenario.stages()) {
            for (Intent intent : stage) {
                scenarioOrder.put(intent.key(), scenarioOrder.size());
                intents.put(intent.key(), intent);
            }
        }

        int aiCalls = 0;
        int cacheHits = 0;
        Map<Long, AiDecision> used = new LinkedHashMap<>();
        Map<String, Candidate> best = new HashMap<>();
        for (AppScreen screen : captured) {
            String cacheKey = cacheKeyOf(screen);
            Optional<AiDecision> cached = decisions.findFirstByScreenHashAndScenarioIdAndPromptVersionAndModelOrderByIdDesc(
                    cacheKey, scenarioId, ai.promptVersion(), ai.model());
            AiDecision decision;
            AiScreenAnswer answer;
            if (cached.isPresent()) {
                decision = cached.get();
                answer = jsonMapper.readValue(decision.getOutputJson(), AiScreenAnswer.class);
                cacheHits++;
            } else {
                answer = ai.mapScreen(scenario, ScreenForAi.from(screen));
                decision = decisions.save(new AiDecision(appId, scenarioId, cacheKey, ai.model(),
                        ai.promptVersion(), summaryOf(screen), jsonMapper.writeValueAsString(answer)));
                aiCalls++;
            }
            used.put(decision.getId(), decision);
            collect(screen, answer, intents, best);
        }

        dropSharedElements(best);
        List<Candidate> chosen = best.values().stream()
                .sorted(Comparator.comparingInt((Candidate c) -> c.screen().getSeq())
                        .thenComparingInt(c -> scenarioOrder.get(c.intentKey())))
                .toList();
        List<MappingStep> steps = chosen.stream()
                .map(c -> new MappingStep(c.intentKey(), c.screen().getTitle(), c.elementRef(), c.submitRef(), c.confidence()))
                .toList();
        List<AiMappingResult.AiStep> aiSteps = chosen.stream().map(c -> toAiStep(c, intents.get(c.intentKey()))).toList();
        AiMappingResult.Accuracy accuracy = accuracyOf(appId, scenarioId, best);

        List<String> errors = validator.validate(scenario, steps);
        if (!errors.isEmpty()) {
            return new AiMappingResult(null, aiSteps, errors, accuracy, aiCalls, cacheHits);
        }
        AppMapping draft = mappings.createDraft(appId, scenarioId, steps, MappingSource.AI);
        // An answer belongs to the first draft it produced; a cache hit later does not move it.
        List<AiDecision> toLink = used.values().stream().filter(d -> d.getMappingId() == null).toList();
        toLink.forEach(d -> d.linkTo(draft.getId()));
        decisions.saveAll(toLink);
        return new AiMappingResult(draft.getId(), aiSteps, List.of(), accuracy, aiCalls, cacheHits);
    }

    /** Keeps only proposals that point at something really on this screen; the most confident per intent wins. */
    private static void collect(AppScreen screen, AiScreenAnswer answer, Map<String, Intent> intents, Map<String, Candidate> best) {
        if (answer == null || answer.placements() == null) {
            return;
        }
        Set<String> refs = screen.getElements().stream().map(SnapshotElement::ref).collect(Collectors.toSet());
        for (AiPlacement p : answer.placements()) {
            if (p == null || !intents.containsKey(p.intentKey()) || !refs.contains(p.elementRef())
                    || !(p.confidence() >= 0 && p.confidence() <= 1)) {
                continue;
            }
            // Only a value step confirms with a separate button; a stray submit is dropped, not the draft.
            boolean submitAllowed = intents.get(p.intentKey()).completion().isValue()
                    && refs.contains(p.submitElementRef()) && !p.submitElementRef().equals(p.elementRef());
            String submit = submitAllowed ? p.submitElementRef() : null;
            Candidate candidate = new Candidate(p.intentKey(), screen, p.elementRef(), submit, p.confidence(), p.reason());
            Candidate previous = best.get(p.intentKey());
            if (previous == null || candidate.confidence() > previous.confidence()) {
                best.put(p.intentKey(), candidate); // a tie keeps the earlier screen
            }
        }
    }

    /**
     * One element serves one step: two steps on the same element would leave the person stuck on the
     * second. The more confident claim keeps it; the other intent goes missing, so no draft is made.
     */
    private static void dropSharedElements(Map<String, Candidate> best) {
        Map<String, Candidate> byElement = new HashMap<>();
        for (Candidate c : List.copyOf(best.values())) {
            String place = c.screen().getSeq() + "\n" + c.elementRef();
            Candidate other = byElement.get(place);
            if (other == null) {
                byElement.put(place, c);
            } else if (c.confidence() > other.confidence()) {
                best.remove(other.intentKey());
                byElement.put(place, c);
            } else {
                best.remove(c.intentKey());
            }
        }
    }

    private static AiMappingResult.AiStep toAiStep(Candidate c, Intent intent) {
        boolean handoff = intent.moneyCritical() && c.confidence() < MONEY_CONFIDENCE_MIN;
        return new AiMappingResult.AiStep(c.intentKey(), c.screen().getTitle(), c.elementRef(), c.submitRef(),
                c.confidence(), c.reason(), intent.moneyCritical(), handoff);
    }

    /**
     * Against a hand-made mapping, when the app has one approved: a step is right when the element the
     * AI chose carries the app's own guide key that the person chose. The AI never saw those keys.
     */
    private AiMappingResult.Accuracy accuracyOf(String appId, String scenarioId, Map<String, Candidate> best) {
        Optional<AppMapping> manual = mappings.findApproved(appId, scenarioId).filter(m -> m.getSource() == MappingSource.MANUAL);
        if (manual.isEmpty()) {
            return null;
        }
        List<MappingStep> expected = mappings.stepsOf(manual.get());
        int correct = 0;
        for (MappingStep step : expected) {
            Candidate c = best.get(step.intentKey());
            if (c == null) {
                continue;
            }
            String chosenKey = c.screen().getElements().stream()
                    .filter(e -> e.ref().equals(c.elementRef())).map(SnapshotElement::guideKey)
                    .filter(Objects::nonNull).findFirst().orElse(null);
            if (step.elementKey().equals(chosenKey)) {
                correct++;
            }
        }
        return new AiMappingResult.Accuracy(correct, expected.size());
    }

    /**
     * Cache key of one screen: its title and its element structure, because the AI reads both. Two
     * screens with the same buttons but different titles (a done screen and an error notice, both with
     * one "확인") must not share an answer. Stored in ai_decision.screen_hash.
     */
    static String cacheKeyOf(AppScreen screen) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((screen.getTitle() + "\n" + screen.getScreenHash()).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }

    /** What the AI was shown, for the audit row: the title and refs only, never values. */
    private static String summaryOf(AppScreen screen) {
        List<String> lines = new ArrayList<>();
        lines.add(screen.getTitle());
        screen.getElements().forEach(e -> lines.add(e.ref()));
        return String.join("\n", lines);
    }
}
