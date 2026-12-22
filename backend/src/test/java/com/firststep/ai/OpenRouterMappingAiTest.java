package com.firststep.ai;

import java.util.List;

import com.firststep.scenario.Completion;
import com.firststep.scenario.Intent;
import com.firststep.scenario.Scenario;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class OpenRouterMappingAiTest {

    private static final String BASE = "https://openrouter.test/api/v1";
    private static final String KEY = "sk-or-secret-test-key";
    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final Scenario SCENARIO = new Scenario("send-allowance", "용돈", List.of(
            List.of(new Intent("enter-amount", "보낼 돈을 넣어요.", true, new Completion("value", "50000")))));
    private static final ScreenForAi SCREEN = new ScreenForAi("얼마를 보낼까요?", List.of(
            new ScreenForAi.Element("@field:보낼 금액", "field", "보낼 금액"),
            new ScreenForAi.Element("@button:다음", "button", "다음")));

    private record Setup(OpenRouterMappingAi ai, MockRestServiceServer server) { }

    private static Setup setup(String key, String model) {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        OpenRouterMappingAi ai = new OpenRouterMappingAi(builder.build(), BASE, key, model,
                new MappingPrompt(JSON), new AiAnswerParser(JSON), JSON);
        return new Setup(ai, server);
    }

    private static String completion(String content) {
        return JSON.writeValueAsString(java.util.Map.of("choices", List.of(java.util.Map.of("message", java.util.Map.of("content", content)))));
    }

    @Test
    void sendsTheKeyModelAndJsonSchemaAndReadsTheAnswer() {
        Setup s = setup(KEY, "some/free-model:free");
        s.server().expect(requestTo(BASE + "/chat/completions"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer " + KEY))
                .andExpect(jsonPath("$.model").value("some/free-model:free"))
                .andExpect(jsonPath("$.messages[0].role").value("system"))
                .andExpect(jsonPath("$.messages[1].role").value("user"))
                .andExpect(jsonPath("$.response_format.type").value("json_schema"))
                .andExpect(jsonPath("$.response_format.json_schema.strict").value(true))
                .andRespond(withSuccess(completion("""
                        {"placements":[{"intentKey":"enter-amount","elementRef":"@field:보낼 금액","submitElementRef":"@button:다음","confidence":0.95,"reason":"금액 칸"}]}"""),
                        MediaType.APPLICATION_JSON));

        AiScreenAnswer answer = s.ai().mapScreen(SCENARIO, SCREEN);

        assertThat(answer.placements()).containsExactly(
                new AiPlacement("enter-amount", "@field:보낼 금액", "@button:다음", 0.95, "금액 칸"));
        assertThat(s.ai().model()).isEqualTo("some/free-model:free");
        assertThat(s.ai().promptVersion()).isEqualTo(MappingPrompt.VERSION);
        s.server().verify();
    }

    @Test
    void quotaExceededIsUnavailableWithoutLeakingTheKey() {
        Setup s = setup(KEY, "m:free");
        s.server().expect(requestTo(BASE + "/chat/completions")).andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        assertThatThrownBy(() -> s.ai().mapScreen(SCENARIO, SCREEN))
                .isInstanceOf(AiUnavailableException.class)
                .hasMessageContaining("429")
                .satisfies(e -> assertThat(String.valueOf(e.getMessage()) + e.getCause()).doesNotContain(KEY));
    }

    @Test
    void serverErrorIsUnavailable() {
        Setup s = setup(KEY, "m:free");
        s.server().expect(requestTo(BASE + "/chat/completions")).andRespond(withStatus(HttpStatus.BAD_GATEWAY));

        assertThatThrownBy(() -> s.ai().mapScreen(SCENARIO, SCREEN)).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void emptyChoicesIsUnavailable() {
        Setup s = setup(KEY, "m:free");
        s.server().expect(requestTo(BASE + "/chat/completions"))
                .andRespond(withSuccess("{\"choices\":[]}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> s.ai().mapScreen(SCENARIO, SCREEN)).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void contentThatIsNotTheSchemaIsUnavailable() {
        Setup s = setup(KEY, "m:free");
        s.server().expect(requestTo(BASE + "/chat/completions"))
                .andRespond(withSuccess(completion("죄송하지만 도와드릴 수 없어요"), MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> s.ai().mapScreen(SCENARIO, SCREEN)).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void missingKeyOrModelFailsWithoutAnyRequest() {
        Setup noKey = setup("", "m:free");
        assertThatThrownBy(() -> noKey.ai().mapScreen(SCENARIO, SCREEN))
                .isInstanceOf(AiUnavailableException.class).hasMessageContaining("OPENROUTER_API_KEY");
        noKey.server().verify();

        Setup noModel = setup(KEY, " ");
        assertThatThrownBy(() -> noModel.ai().mapScreen(SCENARIO, SCREEN))
                .isInstanceOf(AiUnavailableException.class).hasMessageContaining("OPENROUTER_MODEL");
        noModel.server().verify();
    }
}
