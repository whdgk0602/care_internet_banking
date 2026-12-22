package com.firststep.ai;

import java.io.InputStream;
import java.util.List;
import java.util.Map;

import com.firststep.scenario.Intent;
import com.firststep.scenario.Scenario;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

class MappingPromptTest {

    private final JsonMapper json = JsonMapper.builder().build();
    private final MappingPrompt prompt = new MappingPrompt(json);

    private Scenario scenario() throws Exception {
        try (InputStream in = getClass().getResourceAsStream("/scenarios/send-allowance.json")) {
            return json.readValue(in, Scenario.class);
        }
    }

    private static ScreenForAi recipientScreen() {
        return new ScreenForAi("어디로 보낼까요?", List.of(
                new ScreenForAi.Element("@field:받는 분 계좌번호", "field", "받는 분 계좌번호"),
                new ScreenForAi.Element("@button:새싹은행", "button", "새싹은행"),
                new ScreenForAi.Element("@button:다음", "button", "다음")));
    }

    @Test
    void userMessageCarriesEveryIntentKeyAndEveryRef() throws Exception {
        Scenario scenario = scenario();
        String user = prompt.user(scenario, recipientScreen());

        for (List<Intent> stage : scenario.stages()) {
            for (Intent intent : stage) {
                assertThat(user).contains(intent.key());
            }
        }
        assertThat(user).contains("@field:받는 분 계좌번호", "@button:새싹은행", "@button:다음", "어디로 보낼까요?");
    }

    @Test
    void userMessageHasNoGuideKeysNoExpectedValuesAndNoDigitRuns() throws Exception {
        String user = prompt.user(scenario(), recipientScreen());

        assertThat(user).doesNotContain("guideKey", "expected", "32101234567", "321-0123-4567", "50000");
        assertThat(user).doesNotContainPattern("\\d[\\d,.\\-]*\\d[\\d,.\\-]*\\d");
    }

    @Test
    void systemMessageStatesTheRules() {
        assertThat(prompt.system()).contains("ref", "submitElementRef", "confidence", "JSON");
        assertThat(MappingPrompt.VERSION).isEqualTo("v1");
    }

    @Test
    @SuppressWarnings("unchecked")
    void answerSchemaRequiresAllFiveFieldsAndAllowsNullSubmit() {
        Map<String, Object> schema = prompt.answerSchema();
        assertThat(schema.get("additionalProperties")).isEqualTo(false);
        assertThat((List<String>) schema.get("required")).containsExactly("placements");

        Map<String, Object> item = (Map<String, Object>) ((Map<String, Object>) ((Map<String, Object>) schema.get("properties"))
                .get("placements")).get("items");
        assertThat(item.get("additionalProperties")).isEqualTo(false);
        assertThat((List<String>) item.get("required"))
                .containsExactlyInAnyOrder("intentKey", "elementRef", "submitElementRef", "confidence", "reason");
        Map<String, Object> submit = (Map<String, Object>) ((Map<String, Object>) item.get("properties")).get("submitElementRef");
        assertThat((List<String>) submit.get("type")).containsExactlyInAnyOrder("string", "null");
    }
}
