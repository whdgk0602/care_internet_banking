package com.firststep.screen;

import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasLength;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ScreenControllerTest {

    private static final String ADMIN = "test-admin";

    private static final String INTRO = """
            {"title":"본인확인 안내","elements":[{"ref":"@button:시작하기","role":"button","name":"시작하기"}]}""";
    private static final String HOME = """
            {"title":"안녕하세요!","elements":[
              {"ref":"@button:홈","role":"button","name":"홈"},
              {"ref":"@button:이체","role":"button","name":"이체"},
              {"ref":"@button:내역","role":"button","name":"내역"}]}""";
    private static final String HOME_REORDERED = """
            {"title":"다른 제목","elements":[
              {"ref":"@button:내역","role":"button","name":"내역"},
              {"ref":"@button:홈","role":"button","name":"홈"},
              {"ref":"@button:이체","role":"button","name":"이체"}]}""";

    @Autowired
    MockMvc mockMvc;

    private static String body(String... screens) {
        return "{\"screens\":[" + String.join(",", screens) + "]}";
    }

    private ResultActions putScreens(String appId, String body) throws Exception {
        return mockMvc.perform(put("/api/apps/" + appId + "/screens").header("X-Admin-Token", ADMIN)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String screenWith(String name) {
        return "{\"title\":\"t\",\"elements\":[{\"ref\":\"@button:" + name + "\",\"role\":\"button\",\"name\":\"" + name + "\"}]}";
    }

    @Test
    void putWithoutTokenIs401() throws Exception {
        mockMvc.perform(put("/api/apps/a/screens").contentType(MediaType.APPLICATION_JSON).content(body(INTRO)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getWithoutTokenIs401() throws Exception {
        mockMvc.perform(get("/api/apps/a/screens")).andExpect(status().isUnauthorized());
    }

    @Test
    void storesScreensInOrderWithHashes() throws Exception {
        putScreens("screen-two", body(INTRO, HOME))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(2));

        mockMvc.perform(get("/api/apps/screen-two/screens").header("X-Admin-Token", ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.screens.length()").value(2))
                .andExpect(jsonPath("$.screens[0].seq").value(0))
                .andExpect(jsonPath("$.screens[0].title").value("본인확인 안내"))
                .andExpect(jsonPath("$.screens[0].elementCount").value(1))
                .andExpect(jsonPath("$.screens[1].seq").value(1))
                .andExpect(jsonPath("$.screens[1].elementCount").value(3))
                .andExpect(jsonPath("$.screens[1].screenHash", hasLength(64)))
                .andExpect(jsonPath("$.screens[1].capturedAt").isNotEmpty());
    }

    @Test
    void sameElementsInAnotherOrderHaveTheSameHash() throws Exception {
        putScreens("screen-hash", body(HOME, HOME_REORDERED)).andExpect(status().isOk());

        String json = mockMvc.perform(get("/api/apps/screen-hash/screens").header("X-Admin-Token", ADMIN))
                .andReturn().getResponse().getContentAsString();
        String first = json.replaceAll("(?s).*?\"screenHash\":\"([0-9a-f]{64})\".*", "$1");
        mockMvc.perform(get("/api/apps/screen-hash/screens").header("X-Admin-Token", ADMIN))
                .andExpect(jsonPath("$.screens[0].screenHash").value(first))
                .andExpect(jsonPath("$.screens[1].screenHash").value(first));
    }

    @Test
    void puttingAgainReplacesTheOldScreens() throws Exception {
        putScreens("screen-replace", body(INTRO, HOME)).andExpect(status().isOk());
        putScreens("screen-replace", body(HOME)).andExpect(jsonPath("$.count").value(1));

        mockMvc.perform(get("/api/apps/screen-replace/screens").header("X-Admin-Token", ADMIN))
                .andExpect(jsonPath("$.screens.length()").value(1))
                .andExpect(jsonPath("$.screens[0].seq").value(0))
                .andExpect(jsonPath("$.screens[0].elementCount").value(3));
    }

    @Test
    void rejectsDigitRunsSoNoBalanceOrAccountIsStored() throws Exception {
        String balance = """
                {"title":"홈","elements":[{"ref":"@button:잔액 1,250,000원","role":"button","name":"잔액 1,250,000원"}]}""";
        putScreens("screen-digits", body(balance))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors", hasItem(org.hamcrest.Matchers.containsString("digits"))));
    }

    @Test
    void rejectsMoreThanThirtyScreens() throws Exception {
        String many = IntStream.range(0, 31).mapToObj(i -> INTRO).collect(Collectors.joining(","));
        putScreens("screen-many", "{\"screens\":[" + many + "]}").andExpect(status().isBadRequest());
    }

    @Test
    void rejectsUnknownRole() throws Exception {
        String bad = """
                {"title":"t","elements":[{"ref":"@image:로고","role":"image","name":"로고"}]}""";
        putScreens("screen-role", body(bad)).andExpect(status().isBadRequest());
    }

    @Test
    void rejectsRefThatDoesNotMatchRoleAndName() throws Exception {
        String bad = """
                {"title":"t","elements":[{"ref":"@button:보내기","role":"button","name":"다음"}]}""";
        putScreens("screen-ref", body(bad)).andExpect(status().isBadRequest());
    }

    @Test
    void acceptsNumberedDuplicateRefs() throws Exception {
        String dup = """
                {"title":"t","elements":[
                  {"ref":"@button:다음","role":"button","name":"다음"},
                  {"ref":"@button:다음#2","role":"button","name":"다음"}]}""";
        putScreens("screen-dup", body(dup)).andExpect(status().isOk());
    }

    @Test
    void rejectsEmptyScreenListAndEmptyScreen() throws Exception {
        putScreens("screen-empty", "{\"screens\":[]}").andExpect(status().isBadRequest());
        putScreens("screen-empty", body("{\"title\":\"t\",\"elements\":[]}")).andExpect(status().isBadRequest());
        putScreens("screen-empty", "{}").andExpect(status().isBadRequest());
    }

    @Test
    void rejectsOverlongNames() throws Exception {
        putScreens("screen-long", body(screenWith("가".repeat(41)))).andExpect(status().isBadRequest());
    }
}
