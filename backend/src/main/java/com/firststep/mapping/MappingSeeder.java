package com.firststep.mapping;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.List;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Seeds the hand-made practice bank mapping (the manual baseline) if none is approved yet. */
@Component
public class MappingSeeder implements ApplicationRunner {

    private static final List<String> SEEDS = List.of("mappings/practice-bank/send-allowance.json");

    record SeedFile(String appId, String scenarioId, List<MappingStep> steps) { }

    private final MappingService service;
    private final JsonMapper jsonMapper;

    public MappingSeeder(MappingService service, JsonMapper jsonMapper) {
        this.service = service;
        this.jsonMapper = jsonMapper;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (String path : SEEDS) {
            SeedFile seed = read(path);
            if (service.findApproved(seed.appId(), seed.scenarioId()).isEmpty()) {
                AppMapping draft = service.createDraft(seed.appId(), seed.scenarioId(), seed.steps(), MappingSource.MANUAL);
                service.approve(draft.getId());
            }
        }
    }

    private SeedFile read(String path) {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return jsonMapper.readValue(in, SeedFile.class);
        } catch (IOException e) {
            throw new UncheckedIOException("Failed to read seed " + path, e);
        }
    }
}
