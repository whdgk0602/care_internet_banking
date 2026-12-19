package com.firststep.mapping;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

import com.firststep.scenario.Scenario;
import com.firststep.scenario.ScenarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class MappingService {

    private static final TypeReference<List<MappingStep>> STEP_LIST = new TypeReference<>() { };
    /** Matches app_mapping.app_id VARCHAR(50). */
    static final int MAX_APP_ID = 50;

    private final AppMappingRepository repository;
    private final ScenarioRepository scenarios;
    private final MappingValidator validator;
    private final JsonMapper jsonMapper;

    public MappingService(AppMappingRepository repository, ScenarioRepository scenarios,
                          MappingValidator validator, JsonMapper jsonMapper) {
        this.repository = repository;
        this.scenarios = scenarios;
        this.validator = validator;
        this.jsonMapper = jsonMapper;
    }

    @Transactional
    public AppMapping createDraft(String appId, String scenarioId, List<MappingStep> steps, MappingSource source) {
        Scenario scenario = scenarios.find(scenarioId)
                .orElseThrow(() -> new NotFoundException("Unknown scenario: " + scenarioId));
        List<MappingStep> safeSteps = steps == null ? List.of() : steps;
        if (appId == null || appId.isBlank() || appId.length() > MAX_APP_ID) {
            throw new InvalidMappingException(List.of("appId must be 1-" + MAX_APP_ID + " characters"));
        }
        if (safeSteps.stream().anyMatch(Objects::isNull)) {
            throw new InvalidMappingException(List.of("Mapping steps must not be null"));
        }
        List<String> errors = validator.validate(scenario, safeSteps);
        if (errors.isEmpty() && safeSteps.isEmpty()) {
            errors = List.of("Mapping has no steps");
        }
        if (!errors.isEmpty()) {
            throw new InvalidMappingException(errors);
        }
        return repository.save(new AppMapping(appId, scenarioId, jsonMapper.writeValueAsString(safeSteps), source));
    }

    /** Who approves: one shared admin token for now, so one name. */
    static final String APPROVER = "admin";

    /**
     * Approves one mapping and retires the one approved before it. Every mapping of the same app and
     * scenario is locked first, so two approvals at once cannot both stay approved (review M6). The
     * key is read without loading the entity: a mapping already loaded would not be refreshed by the
     * locking query, and its stale status would let the race through.
     */
    @Transactional
    public AppMapping approve(long id) {
        MappingKey key = repository.findKeyById(id)
                .orElseThrow(() -> new NotFoundException("Unknown mapping: " + id));
        List<AppMapping> rows = repository.findForUpdateByAppIdAndScenarioId(key.appId(), key.scenarioId());
        AppMapping mapping = rows.stream().filter(m -> m.getId() == id).findFirst()
                .orElseThrow(() -> new NotFoundException("Unknown mapping: " + id));
        rows.stream().filter(m -> m != mapping && m.getStatus() == MappingStatus.APPROVED).forEach(AppMapping::retire);
        mapping.approve(APPROVER);
        return mapping;
    }

    @Transactional(readOnly = true)
    public Optional<AppMapping> findApproved(String appId, String scenarioId) {
        return repository.findFirstByAppIdAndScenarioIdAndStatus(appId, scenarioId, MappingStatus.APPROVED);
    }

    public List<MappingStep> stepsOf(AppMapping mapping) {
        return jsonMapper.readValue(mapping.getStepsJson(), STEP_LIST);
    }
}
