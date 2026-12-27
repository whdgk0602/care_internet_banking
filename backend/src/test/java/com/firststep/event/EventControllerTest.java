package com.firststep.event;

import java.util.Collections;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EventControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    GuideEventRepository repository;

    private final String session = UUID.randomUUID().toString();
    private final String run = UUID.randomUUID().toString();

    @BeforeEach
    void clean() {
        repository.deleteAll();
    }

    private String event(String type, String extra) {
        return """
                {"sessionId":"%s","runId":"%s","scenarioId":"send-allowance","appId":"practice-bank",
                 "mode":"guide","type":"%s","clientTs":"2026-12-18T10:00:00Z"%s}""".formatted(session, run, type, extra);
    }

    private void postEvents(String json, int expectedStatus) throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().is(expectedStatus));
    }

    @Test
    void storesValidEvents() throws Exception {
        postEvents("[" + event("run_started", "") + "," + event("step_started", ",\"intentKey\":\"login\"") + "]", 202);
        assertThat(repository.count()).isEqualTo(2);
        assertThat(repository.findAll()).extracting(GuideEvent::getType).containsExactlyInAnyOrder("run_started", "step_started");
    }

    @Test
    void storesIntentAnswer() throws Exception {
        postEvents("[" + event("intent_answer", ",\"answer\":\"not_yet\"") + "]", 202);
        assertThat(repository.findAll()).extracting(GuideEvent::getAnswer).containsExactly("not_yet");
    }

    @Test
    void rejectsUnknownFieldSoNamesCannotSneakIn() throws Exception {
        postEvents("[" + event("run_started", ",\"inviteName\":\"민수\"") + "]", 400);
        assertThat(repository.count()).isZero();
    }

    @Test
    void rejectsMoreThanFiftyEvents() throws Exception {
        String many = String.join(",", Collections.nCopies(51, event("wrong_tap", "")));
        postEvents("[" + many + "]", 400);
        assertThat(repository.count()).isZero();
    }

    @Test
    void rejectsEmptyArray() throws Exception {
        postEvents("[]", 400);
    }

    @Test
    void rejectsUnknownType() throws Exception {
        postEvents("[" + event("bogus", "") + "]", 400);
    }

    @Test
    void rejectsAnswerOnNonAnswerEvent() throws Exception {
        postEvents("[" + event("step_started", ",\"answer\":\"yes\"") + "]", 400);
        assertThat(repository.count()).isZero();
    }

    @Test
    void rejectsMissingSessionId() throws Exception {
        String noSession = """
                [{"runId":"%s","scenarioId":"send-allowance","appId":"practice-bank",
                  "mode":"guide","type":"run_started","clientTs":"2026-12-18T10:00:00Z"}]""".formatted(run);
        postEvents(noSession, 400);
    }

    @Test
    void rejectsWholeBatchIfOneEventInvalid() throws Exception {
        postEvents("[" + event("run_started", "") + "," + event("step_started", ",\"answer\":\"yes\"") + "]", 400);
        assertThat(repository.count()).isZero();
    }

    private String navEvent(String type, String detail) {
        String extra = ",\"intentKey\":\"history\"" + (detail == null ? "" : ",\"detail\":\"" + detail + "\"");
        return """
                {"sessionId":"%s","runId":"%s","scenarioId":"find-menu","appId":"neulbom-bank",
                 "mode":"guide","type":"%s","clientTs":"2026-12-27T10:00:00Z"%s}""".formatted(session, run, type, extra);
    }

    @Test
    void acceptsNavEventsWithDetail() throws Exception {
        postEvents("[" + String.join(",", navEvent("nav_started", "keyword"), navEvent("nav_popup_closed", null),
                navEvent("nav_off_path", "상품"), navEvent("nav_recovered", null), navEvent("nav_arrived", "4"),
                navEvent("nav_abandoned", null)) + "]", 202);
        assertThat(repository.findAll()).extracting(GuideEvent::getDetail)
                .containsExactlyInAnyOrder("keyword", null, "상품", null, "4", null);
    }

    @Test
    void rejectsDetailOnOtherTypes() throws Exception {
        postEvents("[" + event("run_started", ",\"detail\":\"x\"") + "]", 400);
        postEvents("[" + navEvent("nav_recovered", "x") + "]", 400);
        postEvents("[" + navEvent("nav_started", null) + "]", 400);
        postEvents("[" + navEvent("nav_started", "voice") + "]", 400);
        postEvents("[" + navEvent("nav_arrived", "many") + "]", 400);
        postEvents("[" + navEvent("nav_arrived", "1000") + "]", 400);
        assertThat(repository.count()).isZero();
    }

    @Test
    void rejectsDigitRunsInOffPathDetail() throws Exception {
        postEvents("[" + navEvent("nav_off_path", "계좌 1234") + "]", 400);
        postEvents("[" + navEvent("nav_off_path", "가".repeat(41)) + "]", 400);
        postEvents("[" + navEvent("nav_off_path", null) + "]", 400);
        assertThat(repository.count()).isZero();
    }
}
