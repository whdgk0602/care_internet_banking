package com.firststep.ai;

import java.util.List;
import java.util.Map;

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

class OpenRouterClientTest {

    private static final String BASE = "https://openrouter.test/api/v1";
    private static final String KEY = "sk-or-secret-test-key";
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final Map<String, Object> SCHEMA = Map.of("type", "object");

    private record Setup(OpenRouterClient client, MockRestServiceServer server) { }

    private static Setup setup(String key, String model) {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        return new Setup(new OpenRouterClient(builder.build(), BASE, key, model, JSON), server);
    }

    @Test
    void sendsSystemUserAndNamedSchemaAndReturnsTheContent() {
        Setup s = setup(KEY, "some/model:free");
        s.server().expect(requestTo(BASE + "/chat/completions"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer " + KEY))
                .andExpect(jsonPath("$.model").value("some/model:free"))
                .andExpect(jsonPath("$.messages[0].content").value("시스템"))
                .andExpect(jsonPath("$.messages[1].content").value("사용자"))
                .andExpect(jsonPath("$.response_format.json_schema.name").value("nav_destinations"))
                .andExpect(jsonPath("$.response_format.json_schema.strict").value(true))
                .andRespond(withSuccess(JSON.writeValueAsString(Map.of("choices",
                        List.of(Map.of("message", Map.of("content", "{\"picks\":[]}"))))), MediaType.APPLICATION_JSON));

        assertThat(s.client().complete("시스템", "사용자", "nav_destinations", SCHEMA)).isEqualTo("{\"picks\":[]}");
        assertThat(s.client().model()).isEqualTo("some/model:free");
        s.server().verify();
    }

    @Test
    void httpErrorIsUnavailableWithoutTheKey() {
        Setup s = setup(KEY, "m:free");
        s.server().expect(requestTo(BASE + "/chat/completions")).andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        assertThatThrownBy(() -> s.client().complete("a", "b", "n", SCHEMA))
                .isInstanceOf(AiUnavailableException.class)
                .hasMessage("OpenRouter answered HTTP 429")
                .satisfies(e -> assertThat(String.valueOf(e.getMessage()) + e.getCause()).doesNotContain(KEY));
    }

    @Test
    void missingKeyOrModelFailsWithoutAnyRequest() {
        Setup noKey = setup(" ", "m:free");
        assertThatThrownBy(() -> noKey.client().complete("a", "b", "n", SCHEMA)).hasMessage("OPENROUTER_API_KEY is not set");
        noKey.server().verify();
        Setup noModel = setup(KEY, "");
        assertThatThrownBy(() -> noModel.client().complete("a", "b", "n", SCHEMA)).hasMessage("OPENROUTER_MODEL is not set");
        assertThat(noModel.client().model()).isEqualTo("openrouter-unset");
    }

    @Test
    void anAnswerWithoutContentIsUnavailable() {
        Setup s = setup(KEY, "m:free");
        s.server().expect(requestTo(BASE + "/chat/completions")).andRespond(withSuccess("{\"choices\":[]}", MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> s.client().complete("a", "b", "n", SCHEMA)).hasMessage("OpenRouter answer had no message content");
    }
}
