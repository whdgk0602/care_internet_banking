package com.firststep.mapping;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.firststep.scenario.Intent;
import com.firststep.scenario.Scenario;
import org.springframework.stereotype.Component;

/**
 * Checks that an app's mapping covers every intent of a scenario exactly once and respects stage order.
 * Intents inside one stage may appear in any order; stages may not go backwards.
 */
@Component
public class MappingValidator {

    public List<String> validate(Scenario scenario, List<MappingStep> steps) {
        Map<String, Integer> stageOf = new HashMap<>();
        Map<String, Intent> intents = new HashMap<>();
        for (int stage = 0; stage < scenario.stages().size(); stage++) {
            for (Intent intent : scenario.stages().get(stage)) {
                stageOf.put(intent.key(), stage);
                intents.put(intent.key(), intent);
            }
        }

        List<String> errors = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        int lastStage = -1;
        String lastKey = null;
        for (MappingStep step : steps) {
            String key = step.intentKey();
            Integer stage = stageOf.get(key);
            if (stage == null) {
                errors.add("Unknown intent: " + key);
                continue;
            }
            if (!seen.add(key)) {
                errors.add("Duplicate intent: " + key);
            }
            if (step.elementKey() == null || step.elementKey().isBlank()) {
                errors.add("Blank elementKey for intent: " + key);
            }
            if (step.confidence() != null && (step.confidence() < 0 || step.confidence() > 1)) {
                errors.add("Confidence must be between 0 and 1 for intent: " + key);
            }
            if (step.submitElementKey() != null && !intents.get(key).completion().isValue()) {
                errors.add("submitElementKey is only allowed on value intents: " + key);
            }
            if (stage < lastStage) {
                errors.add("Intent " + key + " must not come after " + lastKey);
            } else {
                lastStage = stage;
                lastKey = key;
            }
        }
        for (String key : stageOf.keySet()) {
            if (!seen.contains(key)) {
                errors.add("Missing intent: " + key);
            }
        }
        return errors;
    }
}
