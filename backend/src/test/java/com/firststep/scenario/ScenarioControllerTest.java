package com.firststep.scenario;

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
class ScenarioControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void returnsScenarioWithSevenStages() throws Exception {
        mockMvc.perform(get("/api/scenarios/send-allowance"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("손주에게 용돈 보내기"))
                .andExpect(jsonPath("$.stages.length()").value(7))
                .andExpect(jsonPath("$.stages[1][0].completion.expected").value("1234"));
    }

    @Test
    void unknownScenarioIs404() throws Exception {
        mockMvc.perform(get("/api/scenarios/nope")).andExpect(status().isNotFound());
    }
}
