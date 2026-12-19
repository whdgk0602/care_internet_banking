package com.firststep.common;

import java.net.URI;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Review finding C1: the token check matched the raw request URI, while Spring routes on the
 * normalized path (";params" dropped, "%xx" decoded). These URLs reached admin handlers with no token.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminBypassTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void metricsWithMatrixParameterNeedsToken() throws Exception {
        mockMvc.perform(get(URI.create("/api/metrics;x=1/scenarios/send-allowance?appId=practice-bank")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void metricsWithPercentEncodedPathNeedsToken() throws Exception {
        mockMvc.perform(get(URI.create("/api/%6Detrics/scenarios/send-allowance?appId=practice-bank")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void approveWithMatrixParameterNeedsToken() throws Exception {
        mockMvc.perform(post(URI.create("/api/mappings;x=1/1/approve")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createWithMatrixParameterNeedsToken() throws Exception {
        mockMvc.perform(post(URI.create("/api/apps/practice-bank/scenarios/send-allowance/mappings;x"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"steps\":[]}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void publicEndpointsStayOpen() throws Exception {
        mockMvc.perform(get("/api/apps/practice-bank/scenarios/send-allowance/mapping")).andExpect(status().isOk());
        mockMvc.perform(get("/api/scenarios/send-allowance")).andExpect(status().isOk());
    }
}
