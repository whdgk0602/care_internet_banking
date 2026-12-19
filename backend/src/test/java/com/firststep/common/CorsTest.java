package com.firststep.common;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsStringIgnoringCase;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The browser can only read a response that carries CORS headers. A 401 from the admin
 * token check must carry them too, or the dashboard sees a network error instead of 401.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CorsTest {

    private static final String ORIGIN = "http://localhost:3000";

    @Autowired
    MockMvc mockMvc;

    @Test
    void unauthorizedAdminResponseStillCarriesCorsHeaders() throws Exception {
        mockMvc.perform(get("/api/metrics/scenarios/send-allowance").param("appId", "practice-bank")
                        .header("Origin", ORIGIN)
                        .header("X-Admin-Token", "wrong"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Access-Control-Allow-Origin", ORIGIN));
    }

    @Test
    void preflightAllowsTheAdminTokenHeader() throws Exception {
        mockMvc.perform(options("/api/metrics/scenarios/send-allowance")
                        .header("Origin", ORIGIN)
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "X-Admin-Token"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", ORIGIN))
                .andExpect(header().string("Access-Control-Allow-Headers", containsStringIgnoringCase("X-Admin-Token")));
    }

    @Test
    void preflightAllowsPutForUploadingCapturedScreens() throws Exception {
        mockMvc.perform(options("/api/apps/dotori-bank/screens")
                        .header("Origin", ORIGIN)
                        .header("Access-Control-Request-Method", "PUT")
                        .header("Access-Control-Request-Headers", "Content-Type, X-Admin-Token"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Methods", containsStringIgnoringCase("PUT")));
    }

    @Test
    void otherOriginsGetNoCorsHeaders() throws Exception {
        mockMvc.perform(get("/api/health").header("Origin", "https://evil.example"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }
}
