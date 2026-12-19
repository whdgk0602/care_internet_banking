package com.firststep.ai;

import java.io.InputStream;
import java.util.List;

import com.firststep.scenario.Scenario;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Calls the real OpenRouter API once. Excluded from `./gradlew test`; run only with the owner's
 * approval via `./gradlew liveTest`, with OPENROUTER_API_KEY and OPENROUTER_MODEL set.
 */
@Tag("live")
class OpenRouterMappingAiLiveTest {

    @Test
    void mapsTheDotoriAmountScreen() throws Exception {
        JsonMapper json = JsonMapper.builder().build();
        Scenario scenario;
        try (InputStream in = getClass().getResourceAsStream("/scenarios/send-allowance.json")) {
            scenario = json.readValue(in, Scenario.class);
        }
        OpenRouterMappingAi ai = new OpenRouterMappingAi(OpenRouterMappingAi.defaultClient(), "https://openrouter.ai/api/v1",
                System.getenv("OPENROUTER_API_KEY"), System.getenv("OPENROUTER_MODEL"),
                new MappingPrompt(json), new AiAnswerParser(json), json);
        ScreenForAi amount = new ScreenForAi("얼마를 보낼까요?", List.of(
                new ScreenForAi.Element("@field:보낼 금액", "field", "보낼 금액"),
                new ScreenForAi.Element("@button:다음", "button", "다음")));

        long start = System.nanoTime();
        AiScreenAnswer answer = ai.mapScreen(scenario, amount);
        System.out.printf("live answer in %d ms: %s%n", (System.nanoTime() - start) / 1_000_000, answer);

        assertThat(answer.placements()).anySatisfy(p -> {
            assertThat(p.intentKey()).isEqualTo("enter-amount");
            assertThat(p.elementRef()).isEqualTo("@field:보낼 금액");
        });
    }
}
