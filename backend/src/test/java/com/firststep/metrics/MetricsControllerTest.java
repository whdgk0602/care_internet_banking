package com.firststep.metrics;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MetricsControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void requiresAdminToken() throws Exception {
        mockMvc.perform(get("/api/metrics/scenarios/send-allowance").param("appId", "practice-bank"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void returnsMetricsForPracticeBank() throws Exception {
        mockMvc.perform(get("/api/metrics/scenarios/send-allowance").param("appId", "practice-bank")
                        .header("X-Admin-Token", "test-admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.steps.length()").value(9))
                .andExpect(jsonPath("$.steps[0].intentKey").value("id-check-info"))
                .andExpect(jsonPath("$.answers.not_yet").exists());
    }

    @Test
    void unknownScenarioIs404() throws Exception {
        mockMvc.perform(get("/api/metrics/scenarios/nope").param("appId", "practice-bank")
                        .header("X-Admin-Token", "test-admin"))
                .andExpect(status().isNotFound());
    }
}
