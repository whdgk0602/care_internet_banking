package com.firststep.scenario;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import jakarta.annotation.PostConstruct;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;

/** Loads scenario definitions from classpath:scenarios/*.json at startup. */
@Repository
public class ScenarioRepository {

    private final JsonMapper jsonMapper;
    private final Map<String, Scenario> scenarios = new ConcurrentHashMap<>();

    public ScenarioRepository(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    @PostConstruct
    public void load() {
        try {
            Resource[] resources = new PathMatchingResourcePatternResolver().getResources("classpath:scenarios/*.json");
            for (Resource resource : resources) {
                try (InputStream in = resource.getInputStream()) {
                    Scenario scenario = jsonMapper.readValue(in, Scenario.class);
                    scenarios.put(scenario.id(), scenario);
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Failed to load scenarios", e);
        }
    }

    public Optional<Scenario> find(String id) {
        return Optional.ofNullable(scenarios.get(id));
    }
}
