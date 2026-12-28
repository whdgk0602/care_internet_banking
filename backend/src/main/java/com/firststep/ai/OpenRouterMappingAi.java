package com.firststep.ai;

import com.firststep.scenario.Scenario;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.json.JsonMapper;

/** Mapping AI through OpenRouter (a free model while the service is built); the HTTP part is {@link OpenRouterClient}. */
@Component
@ConditionalOnProperty(name = "app.ai.provider", havingValue = "openrouter", matchIfMissing = true)
public class OpenRouterMappingAi implements MappingAi {

    private final OpenRouterClient client;
    private final MappingPrompt prompt;
    private final AiAnswerParser parser;

    @Autowired
    public OpenRouterMappingAi(OpenRouterClient client, MappingPrompt prompt, AiAnswerParser parser) {
        this.client = client;
        this.prompt = prompt;
        this.parser = parser;
    }

    OpenRouterMappingAi(RestClient restClient, String baseUrl, String apiKey, String model,
                        MappingPrompt prompt, AiAnswerParser parser, JsonMapper jsonMapper) {
        this(new OpenRouterClient(restClient, baseUrl, apiKey, model, jsonMapper), prompt, parser);
    }

    static RestClient defaultClient() {
        return OpenRouterClient.defaultClient();
    }

    @Override
    public AiScreenAnswer mapScreen(Scenario scenario, ScreenForAi screen) {
        return parser.parse(client.complete(prompt.system(), prompt.user(scenario, screen), "screen_mapping", prompt.answerSchema()));
    }

    @Override
    public String model() {
        return client.model();
    }

    @Override
    public String promptVersion() {
        return MappingPrompt.VERSION;
    }
}
