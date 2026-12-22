package com.firststep.ai;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import com.firststep.scenario.Scenario;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Mapping AI through OpenRouter's chat completions API (a free model while the service is built).
 * The key and model come only from environment variables; error messages name the cause, never the key.
 */
@Component
@ConditionalOnProperty(name = "app.ai.provider", havingValue = "openrouter", matchIfMissing = true)
public class OpenRouterMappingAi implements MappingAi {

    /** Free models queue requests: one screen took over 60s in the demo, so allow two minutes. */
    private static final Duration TIMEOUT = Duration.ofSeconds(120);

    private final RestClient client;
    private final String baseUrl;
    private final String apiKey;
    private final String model;
    private final MappingPrompt prompt;
    private final AiAnswerParser parser;
    private final JsonMapper jsonMapper;

    @Autowired
    public OpenRouterMappingAi(@Value("${app.ai.openrouter.base-url}") String baseUrl,
                               @Value("${app.ai.openrouter.api-key:}") String apiKey,
                               @Value("${app.ai.openrouter.model:}") String model,
                               MappingPrompt prompt, AiAnswerParser parser, JsonMapper jsonMapper) {
        this(defaultClient(), baseUrl, apiKey, model, prompt, parser, jsonMapper);
    }

    OpenRouterMappingAi(RestClient client, String baseUrl, String apiKey, String model,
                        MappingPrompt prompt, AiAnswerParser parser, JsonMapper jsonMapper) {
        this.client = client;
        this.baseUrl = baseUrl;
        this.apiKey = apiKey == null ? "" : apiKey.strip();
        this.model = model == null ? "" : model.strip();
        this.prompt = prompt;
        this.parser = parser;
        this.jsonMapper = jsonMapper;
    }

    static RestClient defaultClient() {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build());
        factory.setReadTimeout(TIMEOUT);
        return RestClient.builder().requestFactory(factory).build();
    }

    @Override
    public AiScreenAnswer mapScreen(Scenario scenario, ScreenForAi screen) {
        if (apiKey.isEmpty()) {
            throw new AiUnavailableException("OPENROUTER_API_KEY is not set");
        }
        if (model.isEmpty()) {
            throw new AiUnavailableException("OPENROUTER_MODEL is not set");
        }
        Map<String, Object> body = Map.of(
                "model", model,
                "messages", List.of(
                        Map.of("role", "system", "content", prompt.system()),
                        Map.of("role", "user", "content", prompt.user(scenario, screen))),
                "response_format", Map.of("type", "json_schema", "json_schema",
                        Map.of("name", "screen_mapping", "strict", true, "schema", prompt.answerSchema())));
        String response;
        try {
            response = client.post().uri(baseUrl + "/chat/completions")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(jsonMapper.writeValueAsString(body))
                    .retrieve()
                    .body(String.class);
        } catch (RestClientResponseException e) {
            throw new AiUnavailableException("OpenRouter answered HTTP " + e.getStatusCode().value());
        } catch (ResourceAccessException e) {
            throw new AiUnavailableException("OpenRouter could not be reached or timed out");
        } catch (RestClientException e) {
            // e.g. a read timeout while the body streams in; the type names the cause, never the key.
            Throwable root = e.getMostSpecificCause();
            throw new AiUnavailableException("OpenRouter request failed (" + root.getClass().getSimpleName() + ")");
        }
        return parser.parse(contentOf(response));
    }

    private String contentOf(String response) {
        try {
            JsonNode content = jsonMapper.readTree(response == null ? "" : response)
                    .path("choices").path(0).path("message").path("content");
            if (!content.isString()) {
                throw new AiUnavailableException("OpenRouter answer had no message content");
            }
            return content.asString();
        } catch (tools.jackson.core.JacksonException e) {
            throw new AiUnavailableException("OpenRouter answer was not JSON");
        }
    }

    @Override
    public String model() {
        return model.isEmpty() ? "openrouter-unset" : model;
    }

    @Override
    public String promptVersion() {
        return MappingPrompt.VERSION;
    }
}
