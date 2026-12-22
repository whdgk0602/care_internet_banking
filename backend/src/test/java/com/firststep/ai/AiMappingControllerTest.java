package com.firststep.ai;

import java.util.List;

import com.firststep.mapping.AppMappingRepository;
import com.firststep.scenario.Scenario;
import com.firststep.screen.ScreenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static com.firststep.ai.AiFixtures.dotoriAnswers;
import static com.firststep.ai.AiFixtures.dotoriScreens;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AiMappingControllerTest {

    private static final String ADMIN = "test-admin";

    @MockitoBean
    MappingAi ai;

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ScreenService screens;

    @Autowired
    AiDecisionRepository decisions;

    @Autowired
    AppMappingRepository mappings;

    @BeforeEach
    void setUp() {
        decisions.deleteAll();
        when(ai.model()).thenReturn("fake-model");
        when(ai.promptVersion()).thenReturn("test-v1");
    }

    private ResultActions generate(String appId, String scenarioId) throws Exception {
        return mockMvc.perform(post("/api/apps/" + appId + "/scenarios/" + scenarioId + "/ai-mappings")
                .header("X-Admin-Token", ADMIN));
    }

    private void answerCorrectly() {
        var answers = dotoriAnswers();
        when(ai.mapScreen(any(Scenario.class), any(ScreenForAi.class)))
                .thenAnswer(inv -> new AiScreenAnswer(answers.getOrDefault(((ScreenForAi) inv.getArgument(1)).title(), List.of())));
    }

    @Test
    void createsADraftWith201() throws Exception {
        screens.replace("http-ok", dotoriScreens());
        answerCorrectly();

        generate("http-ok", "send-allowance")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mappingId").isNumber())
                .andExpect(jsonPath("$.steps.length()").value(9))
                .andExpect(jsonPath("$.steps[0].reason").value("fake"))
                .andExpect(jsonPath("$.aiCalls").value(8))
                .andExpect(jsonPath("$.errors").isEmpty());
    }

    @Test
    void missingIntentIs422WithoutADraft() throws Exception {
        screens.replace("http-422", dotoriScreens());
        when(ai.mapScreen(any(), any())).thenReturn(new AiScreenAnswer(List.of()));

        generate("http-422", "send-allowance")
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.mappingId").doesNotExist())
                .andExpect(jsonPath("$.errors").isNotEmpty());
    }

    @Test
    void unavailableAiIs503AndCreatesNothing() throws Exception {
        screens.replace("http-503", dotoriScreens());
        when(ai.mapScreen(any(), any())).thenThrow(new AiUnavailableException("free quota exceeded (429)"));
        long before = mappings.count();

        generate("http-503", "send-allowance")
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value("지금은 AI를 쓸 수 없어요"));
        assertThat(mappings.count()).isEqualTo(before);
    }

    @Test
    void noCapturedScreensIs409() throws Exception {
        generate("http-noscreens", "send-allowance")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("화면을 먼저 수집해 주세요"));
    }

    @Test
    void unknownScenarioIs404() throws Exception {
        screens.replace("http-404", dotoriScreens());
        generate("http-404", "nope").andExpect(status().isNotFound());
    }

    @Test
    void withoutTokenIs401() throws Exception {
        mockMvc.perform(post("/api/apps/a/scenarios/send-allowance/ai-mappings")).andExpect(status().isUnauthorized());
    }
}
