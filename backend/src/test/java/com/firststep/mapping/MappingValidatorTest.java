package com.firststep.mapping;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import com.firststep.scenario.Scenario;
import com.firststep.scenario.ScenarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

class MappingValidatorTest {

    private static final String[] PRACTICE_ORDER = {"id-check-info", "login", "open-transfer", "select-bank",
            "enter-account", "enter-amount", "confirm", "enter-pin", "check-done"};

    private final MappingValidator validator = new MappingValidator();
    private Scenario scenario;

    @BeforeEach
    void setUp() {
        ScenarioRepository repository = new ScenarioRepository(JsonMapper.builder().build());
        repository.load();
        scenario = repository.find("send-allowance").orElseThrow();
    }

    private static List<MappingStep> steps(String... keys) {
        return new ArrayList<>(Arrays.stream(keys).map(k -> new MappingStep(k, "s", "el-" + k, null)).toList());
    }

    private static List<MappingStep> withConfidence(String key, Double confidence) {
        List<MappingStep> list = steps(PRACTICE_ORDER);
        int i = list.indexOf(list.stream().filter(m -> m.intentKey().equals(key)).findFirst().orElseThrow());
        MappingStep old = list.get(i);
        list.set(i, new MappingStep(old.intentKey(), old.screen(), old.elementKey(), old.submitElementKey(), confidence));
        return list;
    }

    @Test
    void rejectsConfidenceOutsideZeroToOne() {
        assertThat(validator.validate(scenario, withConfidence("confirm", 1.2)))
                .containsExactly("Confidence must be between 0 and 1 for intent: confirm");
        assertThat(validator.validate(scenario, withConfidence("login", -0.1)))
                .containsExactly("Confidence must be between 0 and 1 for intent: login");
    }

    @Test
    void acceptsMissingOrValidConfidence() {
        assertThat(validator.validate(scenario, withConfidence("confirm", null))).isEmpty();
        assertThat(validator.validate(scenario, withConfidence("confirm", 0.95))).isEmpty();
    }

    @Test
    void acceptsPracticeOrder() {
        assertThat(validator.validate(scenario, steps(PRACTICE_ORDER))).isEmpty();
    }

    @Test
    void acceptsAppOrderWithinStage() {
        var steps = steps("id-check-info", "login", "open-transfer", "enter-amount", "select-bank", "enter-account",
                "confirm", "enter-pin", "check-done");
        assertThat(validator.validate(scenario, steps)).isEmpty();
    }

    @Test
    void rejectsStageOrderViolation() {
        var steps = steps("id-check-info", "login", "open-transfer", "confirm", "select-bank", "enter-account",
                "enter-amount", "enter-pin", "check-done");
        assertThat(validator.validate(scenario, steps)).anyMatch(e -> e.contains("confirm"));
    }

    @Test
    void rejectsMissingIntent() {
        var steps = steps("id-check-info", "login", "open-transfer", "select-bank", "enter-account", "enter-amount",
                "confirm", "check-done");
        assertThat(validator.validate(scenario, steps)).anyMatch(e -> e.contains("enter-pin"));
    }

    @Test
    void rejectsDuplicateIntent() {
        var steps = steps(PRACTICE_ORDER);
        steps.add(2, new MappingStep("login", "s", "el-login-2", null));
        assertThat(validator.validate(scenario, steps)).anyMatch(e -> e.contains("login"));
    }

    @Test
    void rejectsUnknownIntent() {
        var steps = steps(PRACTICE_ORDER);
        steps.add(new MappingStep("hack", "s", "el-hack", null));
        assertThat(validator.validate(scenario, steps)).anyMatch(e -> e.contains("hack"));
    }

    @Test
    void rejectsBlankElementKey() {
        var steps = steps(PRACTICE_ORDER);
        steps.set(0, new MappingStep("id-check-info", "s", " ", null));
        assertThat(validator.validate(scenario, steps)).anyMatch(e -> e.contains("id-check-info"));
    }

    @Test
    void rejectsSubmitKeyOnTapIntent() {
        var steps = steps(PRACTICE_ORDER);
        steps.set(6, new MappingStep("confirm", "s", "el-confirm", "el-next"));
        assertThat(validator.validate(scenario, steps)).anyMatch(e -> e.contains("confirm"));
    }

    @Test
    void acceptsSubmitKeyOnValueIntent() {
        var steps = steps(PRACTICE_ORDER);
        steps.set(4, new MappingStep("enter-account", "s", "el-account", "el-next"));
        assertThat(validator.validate(scenario, steps)).isEmpty();
    }
}
