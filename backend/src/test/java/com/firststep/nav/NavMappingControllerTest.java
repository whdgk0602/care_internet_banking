package com.firststep.nav;

import com.firststep.ai.AiDecisionRepository;
import com.firststep.ai.AiUnavailableException;
import com.firststep.screen.ScreenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

import static com.firststep.nav.NavFixtures.links;
import static com.firststep.nav.NavFixtures.pick;
import static com.firststep.nav.NavFixtures.rightAnswer;
import static com.firststep.nav.NavFixtures.screens;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NavMappingControllerTest {

    private static final String ADMIN = "test-admin";

    @MockitoBean
    DestinationAi ai;

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ScreenService screens;

    @Autowired
    AiDecisionRepository decisions;

    @BeforeEach
    void setUp() {
        decisions.deleteAll();
        when(ai.model()).thenReturn("fake-model");
        when(ai.promptVersion()).thenReturn("nav-http");
    }

    private long generateAndReadId(String appId) throws Exception {
        String body = mockMvc.perform(post("/api/apps/" + appId + "/nav-mappings").header("X-Admin-Token", ADMIN))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonMapper.builder().build().readTree(body).get("id").asLong();
    }

    @Test
    void adminOnly() throws Exception {
        mockMvc.perform(post("/api/apps/nav-x/nav-mappings")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/apps/nav-x/nav-mappings")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/nav-mappings/1/approve")).andExpect(status().isUnauthorized());
    }

    @Test
    void createsADraftWith201AndListsIt() throws Exception {
        screens.replace("nav-http", screens(), links());
        when(ai.findDestinations(anyList())).thenReturn(rightAnswer());

        long id = generateAndReadId("nav-http");

        mockMvc.perform(get("/api/apps/nav-http/nav-mappings").param("status", "DRAFT").header("X-Admin-Token", ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].status").value("DRAFT"))
                .andExpect(jsonPath("$[0].routes.length()").value(4))
                .andExpect(jsonPath("$[0].routes[3].steps[1].elementRef").value("@button:지로/공과금"));
    }

    @Test
    void answers422WithWhatIsMissing() throws Exception {
        screens.replace("nav-422", screens(), links());
        when(ai.findDestinations(anyList())).thenReturn(new AiDestinationAnswer(java.util.List.of(pick("transfer", "이체하기", 0.9))));

        mockMvc.perform(post("/api/apps/nav-422/nav-mappings").header("X-Admin-Token", ADMIN))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.id").doesNotExist())
                .andExpect(jsonPath("$.missing.length()").value(3));
    }

    @Test
    void publicReadReturnsOnlyApproved() throws Exception {
        screens.replace("nav-public", screens(), links());
        when(ai.findDestinations(anyList())).thenReturn(rightAnswer());
        long id = generateAndReadId("nav-public");

        mockMvc.perform(get("/api/apps/nav-public/nav-mapping")).andExpect(status().isNotFound());

        mockMvc.perform(post("/api/nav-mappings/" + id + "/approve").header("X-Admin-Token", ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/apps/nav-public/nav-mapping"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.appId").value("nav-public"))
                .andExpect(jsonPath("$.source").value("AI"))
                .andExpect(jsonPath("$.routes[0].destination").value("transfer"))
                .andExpect(jsonPath("$.routes[0].targetScreen").value("이체하기"));
    }

    @Test
    void approvingAnUnknownMappingIs404() throws Exception {
        mockMvc.perform(post("/api/nav-mappings/999999/approve").header("X-Admin-Token", ADMIN)).andExpect(status().isNotFound());
    }

    @Test
    void answers503WhenAiUnavailable() throws Exception {
        screens.replace("nav-503", screens(), links());
        when(ai.findDestinations(anyList())).thenThrow(new AiUnavailableException("quota"));

        mockMvc.perform(post("/api/apps/nav-503/nav-mappings").header("X-Admin-Token", ADMIN))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value("지금은 AI를 쓸 수 없어요"));
    }

    @Test
    void answers409WithoutScreens() throws Exception {
        mockMvc.perform(post("/api/apps/nav-empty/nav-mappings").header("X-Admin-Token", ADMIN))
                .andExpect(status().isConflict());
    }
}
