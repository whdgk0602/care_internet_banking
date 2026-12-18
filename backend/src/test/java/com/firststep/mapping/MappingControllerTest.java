package com.firststep.mapping;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MappingControllerTest {

    private static final String ADMIN = "test-admin";
    private static final String VALID_STEPS = """
            {"source":"MANUAL","steps":[
              {"intentKey":"id-check-info","screen":"intro","elementKey":"intro-next"},
              {"intentKey":"login","screen":"login","elementKey":"login-pin"},
              {"intentKey":"open-transfer","screen":"home","elementKey":"home-send"},
              {"intentKey":"enter-amount","screen":"amount","elementKey":"amount-input","submitElementKey":"amount-next"},
              {"intentKey":"select-bank","screen":"recipient","elementKey":"bank-a"},
              {"intentKey":"enter-account","screen":"recipient","elementKey":"account-input"},
              {"intentKey":"confirm","screen":"confirm","elementKey":"confirm-send"},
              {"intentKey":"enter-pin","screen":"pin","elementKey":"transfer-pin"},
              {"intentKey":"check-done","screen":"done","elementKey":"done-ok"}
            ]}""";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    JsonMapper jsonMapper;

    private String mappingsUrl(String appId) {
        return "/api/apps/" + appId + "/scenarios/send-allowance/mappings";
    }

    private String approvedUrl(String appId) {
        return "/api/apps/" + appId + "/scenarios/send-allowance/mapping";
    }

    private long createDraft(String appId) throws Exception {
        String body = mockMvc.perform(post(mappingsUrl(appId)).header("X-Admin-Token", ADMIN)
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_STEPS))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString();
        JsonNode node = jsonMapper.readTree(body);
        return node.get("id").asLong();
    }

    @Test
    void createWithoutTokenIs401() throws Exception {
        mockMvc.perform(post(mappingsUrl("bank-noauth")).contentType(MediaType.APPLICATION_JSON).content(VALID_STEPS))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void approveWithWrongTokenIs401() throws Exception {
        mockMvc.perform(post("/api/mappings/1/approve").header("X-Admin-Token", "wrong"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void draftIsNotServedUntilApproved() throws Exception {
        long id = createDraft("bank-draft");
        mockMvc.perform(get(approvedUrl("bank-draft"))).andExpect(status().isNotFound());

        mockMvc.perform(post("/api/mappings/" + id + "/approve").header("X-Admin-Token", ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get(approvedUrl("bank-draft")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.appId").value("bank-draft"))
                .andExpect(jsonPath("$.source").value("MANUAL"))
                .andExpect(jsonPath("$.steps[0].intentKey").value("id-check-info"))
                .andExpect(jsonPath("$.steps[3].submitElementKey").value("amount-next"));
    }

    @Test
    void invalidStepsAre400WithErrors() throws Exception {
        String invalid = """
                {"source":"MANUAL","steps":[{"intentKey":"hack","screen":"s","elementKey":"x"}]}""";
        mockMvc.perform(post(mappingsUrl("bank-invalid")).header("X-Admin-Token", ADMIN)
                        .contentType(MediaType.APPLICATION_JSON).content(invalid))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors").isNotEmpty());
    }

    @Test
    void unknownScenarioIs404OnCreate() throws Exception {
        mockMvc.perform(post("/api/apps/bank-x/scenarios/nope/mappings").header("X-Admin-Token", ADMIN)
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_STEPS))
                .andExpect(status().isNotFound());
    }

    @Test
    void approvingUnknownMappingIs404() throws Exception {
        mockMvc.perform(post("/api/mappings/999999/approve").header("X-Admin-Token", ADMIN))
                .andExpect(status().isNotFound());
    }

    @Test
    void approvingSecondDraftRetiresFirst() throws Exception {
        long first = createDraft("bank-two");
        mockMvc.perform(post("/api/mappings/" + first + "/approve").header("X-Admin-Token", ADMIN))
                .andExpect(status().isOk());
        long second = createDraft("bank-two");
        mockMvc.perform(post("/api/mappings/" + second + "/approve").header("X-Admin-Token", ADMIN))
                .andExpect(status().isOk());

        mockMvc.perform(get(approvedUrl("bank-two")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(second));
    }

    @Test
    void practiceBankMappingIsSeededOnStartup() throws Exception {
        mockMvc.perform(get(approvedUrl("practice-bank")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.source").value("MANUAL"))
                .andExpect(jsonPath("$.steps.length()").value(9))
                .andExpect(jsonPath("$.steps[4].submitElementKey").value("recipient-next"));
    }
}
