package com.firststep.nav;

import java.util.List;

import com.firststep.ai.OpenRouterClient;
import com.firststep.ai.ScreenForAi;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Destination picks through OpenRouter: one request for all four destinations. */
@Component
@ConditionalOnProperty(name = "app.ai.provider", havingValue = "openrouter", matchIfMissing = true)
public class OpenRouterDestinationAi implements DestinationAi {

    private final OpenRouterClient client;
    private final NavPrompt prompt;

    public OpenRouterDestinationAi(OpenRouterClient client, NavPrompt prompt) {
        this.client = client;
        this.prompt = prompt;
    }

    @Override
    public AiDestinationAnswer findDestinations(List<ScreenForAi> screens) {
        return NavPrompt.parse(client.complete(prompt.system(), prompt.user(screens), "nav_destinations", prompt.answerSchema()));
    }

    @Override
    public String model() {
        return client.model();
    }

    @Override
    public String promptVersion() {
        return NavPrompt.VERSION;
    }
}
