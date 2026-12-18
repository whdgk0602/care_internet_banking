package com.firststep.scenario;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScenarioController {

    private final ScenarioRepository scenarios;

    public ScenarioController(ScenarioRepository scenarios) {
        this.scenarios = scenarios;
    }

    @GetMapping("/api/scenarios/{id}")
    public ResponseEntity<Scenario> get(@PathVariable String id) {
        return ResponseEntity.of(scenarios.find(id));
    }
}
