package com.firststep.nav;

import com.firststep.ai.OpenRouterClient;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.ai.provider", havingValue = "openrouter", matchIfMissing = true)
public class OpenRouterDestinationClassifier implements DestinationClassifier {

    private final OpenRouterClient client;
    private final NavPrompt prompt;

    public OpenRouterDestinationClassifier(OpenRouterClient client, NavPrompt prompt) {
        this.client = client;
        this.prompt = prompt;
    }

    @Override
    public String classify(String maskedText) {
        return NavPrompt.parseDestination(client.complete(prompt.classifySystem(), prompt.classifyUser(maskedText),
                "nav_classify", prompt.classifySchema()));
    }
}
