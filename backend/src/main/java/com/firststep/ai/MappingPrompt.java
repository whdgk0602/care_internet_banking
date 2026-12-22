package com.firststep.ai;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import com.firststep.scenario.Intent;
import com.firststep.scenario.Scenario;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * The one prompt every mapping AI uses (OpenRouter now, Claude later), so their answers are comparable.
 * Changing the wording means a new VERSION: cached answers are keyed by it.
 */
@Component
public class MappingPrompt {

    public static final String VERSION = "v1";

    /** Same rule as the screen validator: three or more digits, even with separators, never leave the server. */
    private static final Pattern DIGIT_RUN = Pattern.compile("\\d[\\d,.\\-]*\\d[\\d,.\\-]*\\d");

    private static final String SYSTEM = """
            너는 가상 은행 앱의 화면을 읽고, 어르신 안내 시나리오의 할 일이 그 화면의 어느 요소에서 일어나는지 찾는다.

            입력: 시나리오의 할 일 목록(key, 안내 문구, 완료 방식 tap/value, stage 번호)과 화면 하나(title, 요소 목록 ref·role·name).

            규칙:
            1. 이 화면에서 일어나는 할 일만 고른다. 이 화면에 없는 할 일은 빼고, 절대 지어내지 않는다. 해당이 없으면 placements를 빈 배열로 답한다.
            2. elementRef와 submitElementRef에는 요소 목록에 있는 ref를 글자 그대로만 쓴다.
            3. tap 할 일은 누를 버튼이나 링크를 고르고, submitElementRef는 항상 null이다.
            4. value 할 일은 값을 넣는 요소(role이 field 또는 textbox)를 고른다. 그 값을 확정하는 버튼(예: "다음")이 같은 화면에 있으면 submitElementRef에 넣는다.
               한 화면에 value 할 일이 여럿이면 그 버튼은 화면에서 마지막으로 입력하는 value 할 일 하나에만 넣고, 나머지는 null이다.
            5. 한 요소에는 할 일 하나만 둔다.
            6. confidence는 0과 1 사이 숫자로 정직하게 적는다. 이름이 애매하거나 추측이면 낮게(0.6 이하) 적는다.
            7. reason은 왜 그 요소인지 한국어 한 문장으로 적는다.
            8. 지정된 JSON 형식으로만 답하고, 다른 글은 쓰지 않는다.
            """;

    private final JsonMapper jsonMapper;

    public MappingPrompt(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    public String system() {
        return SYSTEM;
    }

    /** The scenario's intents and one screen as JSON. No expected values, no guide keys, no digit runs. */
    public String user(Scenario scenario, ScreenForAi screen) {
        List<Map<String, Object>> intents = new ArrayList<>();
        for (int stage = 0; stage < scenario.stages().size(); stage++) {
            for (Intent intent : scenario.stages().get(stage)) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("key", intent.key());
                item.put("guide", mask(intent.guideText()));
                item.put("completion", intent.completion().type());
                item.put("stage", stage + 1);
                intents.add(item);
            }
        }
        List<Map<String, Object>> elements = new ArrayList<>();
        for (ScreenForAi.Element e : screen.elements()) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("ref", e.ref());
            item.put("role", e.role());
            item.put("name", mask(e.name()));
            elements.add(item);
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("scenario", mask(scenario.title()));
        body.put("intents", intents);
        body.put("screen", Map.of("title", mask(screen.title()), "elements", elements));
        return jsonMapper.writeValueAsString(body);
    }

    /** JSON schema of {@link AiScreenAnswer}, strict: every field required, nothing extra. */
    public Map<String, Object> answerSchema() {
        Map<String, Object> props = new LinkedHashMap<>();
        props.put("intentKey", Map.of("type", "string"));
        props.put("elementRef", Map.of("type", "string"));
        props.put("submitElementRef", Map.of("type", List.of("string", "null")));
        props.put("confidence", Map.of("type", "number"));
        props.put("reason", Map.of("type", "string"));
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("type", "object");
        item.put("properties", props);
        item.put("required", List.of("intentKey", "elementRef", "submitElementRef", "confidence", "reason"));
        item.put("additionalProperties", false);
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Map.of("placements", Map.of("type", "array", "items", item)));
        schema.put("required", List.of("placements"));
        schema.put("additionalProperties", false);
        return schema;
    }

    private static String mask(String text) {
        return text == null ? "" : DIGIT_RUN.matcher(text).replaceAll("#");
    }
}
