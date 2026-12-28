package com.firststep.nav;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import com.firststep.ai.AiDecision;
import com.firststep.ai.AiDecisionRepository;
import com.firststep.ai.NoScreensException;
import com.firststep.ai.ScreenForAi;
import com.firststep.mapping.MappingSource;
import com.firststep.mapping.MappingStatus;
import com.firststep.mapping.NotFoundException;
import com.firststep.screen.AppScreen;
import com.firststep.screen.ScreenService;
import com.firststep.screen.ScreenSnapshot;
import com.firststep.screen.ScreenTransition;
import com.firststep.screen.SnapshotElement;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Builds the routes to the four destinations of one app. The AI only says which screen each
 * destination is; the route is the shortest path on the captured map (RouteFinder), so it can never
 * contain a tap nobody made. A destination whose screen was not captured, or which no captured link
 * reaches, makes the whole mapping incomplete: nothing is saved. A person approves the draft.
 */
@Service
public class NavMappingService {

    /** The ai_decision rows of destination picks carry this scenario id. */
    public static final String SCENARIO_ID = "find-menu";

    static final String APPROVER = "admin";

    static final String NOT_PICKED = "AI가 화면을 고르지 못함";
    static final String NOT_CAPTURED = "수집한 화면에 없는 제목";
    static final String NO_ROUTE = "지도에 길이 없음";

    private static final TypeReference<List<NavRoute>> ROUTES = new TypeReference<>() { };

    private final DestinationAi ai;
    private final ScreenService screens;
    private final NavMappingRepository repository;
    private final AiDecisionRepository decisions;
    private final JsonMapper jsonMapper;

    public NavMappingService(DestinationAi ai, ScreenService screens, NavMappingRepository repository,
                             AiDecisionRepository decisions, JsonMapper jsonMapper) {
        this.ai = ai;
        this.screens = screens;
        this.repository = repository;
        this.decisions = decisions;
        this.jsonMapper = jsonMapper;
    }

    /** Not one transaction on purpose: the AI call is slow, and its answer is kept (audit, cache) at once. */
    public NavMappingResult generate(String appId) {
        List<AppScreen> captured = screens.list(appId);
        List<ScreenSnapshot> snapshots = captured.stream()
                .map(s -> new ScreenSnapshot(s.getTitle(), s.getElements(), s.isPopup())).toList();
        List<ScreenForAi> visible = NavPrompt.visibleScreens(snapshots);
        if (visible.isEmpty()) {
            throw new NoScreensException(appId);
        }

        String cacheKey = NavPrompt.cacheKeyOf(visible);
        Optional<AiDecision> cached = decisions.findFirstByScreenHashAndScenarioIdAndPromptVersionAndModelOrderByIdDesc(
                cacheKey, SCENARIO_ID, ai.promptVersion(), ai.model());
        AiDestinationAnswer answer;
        int aiCalls = 0;
        int cacheHits = 0;
        if (cached.isPresent()) {
            answer = jsonMapper.readValue(cached.get().getOutputJson(), AiDestinationAnswer.class);
            cacheHits++;
        } else {
            answer = ai.findDestinations(visible);
            decisions.save(new AiDecision(appId, SCENARIO_ID, cacheKey, ai.model(), ai.promptVersion(),
                    visible.stream().map(ScreenForAi::title).collect(Collectors.joining("\n")),
                    jsonMapper.writeValueAsString(answer)));
            aiCalls++;
        }

        List<RouteFinder.Screen> map = captured.stream().map(s -> new RouteFinder.Screen(s.getTitle(), s.isPopup(),
                s.getElements() == null ? null : s.getElements().stream().map(SnapshotElement::ref).collect(Collectors.toSet()))).toList();
        List<ScreenTransition> links = screens.transitions(appId);
        Set<String> titles = visible.stream().map(ScreenForAi::title).collect(Collectors.toSet());
        List<NavRoute> routes = new ArrayList<>();
        List<NavMappingResult.Missing> missing = new ArrayList<>();
        for (Destination d : Destinations.ALL) {
            Optional<AiDestinationAnswer.Pick> pick = answer.picks() == null ? Optional.empty() : answer.picks().stream()
                    .filter(p -> p != null && d.key().equals(p.destination()))
                    .max(Comparator.comparingDouble(AiDestinationAnswer.Pick::confidence));
            if (pick.isEmpty()) {
                missing.add(new NavMappingResult.Missing(d.key(), NOT_PICKED));
                continue;
            }
            String title = pick.get().screenTitle();
            if (!titles.contains(title)) {
                missing.add(new NavMappingResult.Missing(d.key(), NOT_CAPTURED));
                continue;
            }
            Optional<List<NavStep>> steps = RouteFinder.find(map, links, title);
            if (steps.isEmpty()) {
                missing.add(new NavMappingResult.Missing(d.key(), NO_ROUTE));
                continue;
            }
            routes.add(new NavRoute(d.key(), title, steps.get(), clamp(pick.get().confidence()), pick.get().reason()));
        }

        if (!missing.isEmpty()) {
            return new NavMappingResult(null, routes, missing, aiCalls, cacheHits);
        }
        NavMapping draft = repository.save(new NavMapping(appId, MappingSource.AI, jsonMapper.writeValueAsString(routes)));
        return new NavMappingResult(draft.getId(), routes, List.of(), aiCalls, cacheHits);
    }

    private static double clamp(double confidence) {
        return Double.isNaN(confidence) ? 0 : Math.max(0, Math.min(1, confidence));
    }

    /** Approves one mapping and retires the app's earlier approved one, under a lock on the app's rows. */
    @Transactional
    public NavMapping approve(long id) {
        String appId = repository.findAppIdById(id).orElseThrow(() -> new NotFoundException("Unknown nav mapping: " + id));
        List<NavMapping> rows = repository.findForUpdateByAppId(appId);
        NavMapping mapping = rows.stream().filter(m -> m.getId() == id).findFirst()
                .orElseThrow(() -> new NotFoundException("Unknown nav mapping: " + id));
        rows.stream().filter(m -> m != mapping && m.getStatus() == MappingStatus.APPROVED).forEach(NavMapping::retire);
        mapping.approve(APPROVER);
        return mapping;
    }

    @Transactional(readOnly = true)
    public List<NavMapping> list(String appId, MappingStatus status) {
        return repository.findByAppIdAndStatusOrderByIdDesc(appId, status);
    }

    @Transactional(readOnly = true)
    public Optional<NavMapping> findApproved(String appId) {
        return repository.findFirstByAppIdAndStatus(appId, MappingStatus.APPROVED);
    }

    public List<NavRoute> routesOf(NavMapping mapping) {
        return jsonMapper.readValue(mapping.getRoutesJson(), ROUTES);
    }
}
