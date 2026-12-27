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
class NavMetricsControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void adminOnlyAndListsTheFourDestinations() throws Exception {
        mockMvc.perform(get("/api/metrics/navigation").param("appId", "neulbom-bank")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/metrics/navigation").param("appId", "empty-bank").header("X-Admin-Token", "test-admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].destination").value("transfer"))
                .andExpect(jsonPath("$[0].byMethod.button").value(0));
    }
}
