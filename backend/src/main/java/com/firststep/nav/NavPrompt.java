package com.firststep.nav;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import com.firststep.ai.AiAnswerParser;
import com.firststep.ai.AiUnavailableException;
import com.firststep.ai.ScreenForAi;
import com.firststep.screen.ScreenSnapshot;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * The prompt that asks which screen each destination is. Changing the wording means a new VERSION:
 * cached answers are keyed by it. The AI sees titles and element roles and names only: no guide
 * keys, no digit runs, no popups and no shared "empty" screen.
 */
@Component
public class NavPrompt {

    public static final String VERSION = "nav-v1";

    /** The shared screen every unbuilt menu of a practice app leads to; it is never a destination. */
    public static final String EMPTY_TITLE = "연습용 앱이라 비어 있어요";

    /** Same rule as the screen validator and the mapping prompt. */
    private static final Pattern DIGIT_RUN = Pattern.compile("\\d[\\d,.\\-]*\\d[\\d,.\\-]*\\d");

    private static final String SYSTEM = """
            너는 은행 앱의 화면 목록을 읽고, 어르신이 하려는 일(목적지)마다 그 일을 하는 화면을 고른다.

            입력: 목적지 목록(key, 설명)과 앱의 화면 목록(title, 요소 role·name).

            규칙:
            1. 목적지마다 그 일을 실제로 하는 화면 하나를 고른다. 메뉴나 홈처럼 거쳐 가는 화면이 아니라 도착하는 화면이다.
            2. screenTitle에는 화면 목록에 있는 title을 글자 그대로만 쓴다.
            3. 알맞은 화면이 없으면 그 목적지는 picks에서 빼고, 절대 지어내지 않는다.
            4. destination에는 목적지 key를 그대로 쓴다. 한 목적지는 한 번만 답한다.
            5. confidence는 0과 1 사이 숫자로 정직하게 적는다. 이름이 애매하면 낮게(0.6 이하) 적는다.
            6. reason은 왜 그 화면인지 한국어 한 문장으로 적는다.
            7. 지정된 JSON 형식으로만 답하고, 다른 글은 쓰지 않는다.
            """;

    private static final String CLASSIFY_SYSTEM = """
            너는 어르신이 은행 앱에서 하고 싶은 일을 말한 문장을 읽고, 목적지 목록 중 하나로 분류한다.

            규칙:
            1. 문장이 목적지 하나에 분명히 맞으면 그 key를 destination에 쓴다.
            2. 맞는 목적지가 없거나, 둘 이상이거나, 애매하면 "none"을 쓴다. 절대 지어내지 않는다.
            3. 지정된 JSON 형식으로만 답하고, 다른 글은 쓰지 않는다.
            """;

    private final JsonMapper jsonMapper;

    public NavPrompt(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    /**
     * What the AI may see: one copy per title (the first captured), without popups, the empty screen
     * or guide keys. Order is capture order.
     */
    public static List<ScreenForAi> visibleScreens(List<ScreenSnapshot> screens) {
        Set<String> seen = new LinkedHashSet<>();
        List<ScreenForAi> visible = new ArrayList<>();
        for (ScreenSnapshot s : screens) {
            if (s.isPopup() || EMPTY_TITLE.equals(s.title()) || !seen.add(s.title())) {
                continue;
            }
            visible.add(new ScreenForAi(s.title(),
                    s.elements().stream().map(e -> new ScreenForAi.Element(e.ref(), e.role(), e.name())).toList()));
        }
        return visible;
    }

    /** Cache key of the whole visible app: titles and each screen's sorted refs, SHA-256. */
    public static String cacheKeyOf(List<ScreenForAi> visible) {
        StringBuilder text = new StringBuilder();
        for (ScreenForAi s : visible) {
            text.append(s.title()).append('\n');
            s.elements().stream().map(ScreenForAi.Element::ref).sorted().forEach(r -> text.append(r).append('\n'));
            text.append('\n');
        }
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(text.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }

    public String system() {
        return SYSTEM;
    }

    /** The four destinations and the visible screens as JSON, digit runs masked. */
    public String user(List<ScreenForAi> visible) {
        List<Map<String, Object>> destinations = new ArrayList<>();
        for (Destination d : Destinations.ALL) {
            destinations.add(Map.of("key", d.key(), "description", d.description()));
        }
        List<Map<String, Object>> screens = new ArrayList<>();
        for (ScreenForAi s : visible) {
            List<Map<String, Object>> elements = new ArrayList<>();
            for (ScreenForAi.Element e : s.elements()) {
                elements.add(Map.of("role", e.role(), "name", mask(e.name())));
            }
            Map<String, Object> screen = new LinkedHashMap<>();
            screen.put("title", mask(s.title()));
            screen.put("elements", elements);
            screens.add(screen);
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("destinations", destinations);
        body.put("screens", screens);
        return jsonMapper.writeValueAsString(body);
    }

    /** JSON schema of {@link AiDestinationAnswer}, strict. */
    public Map<String, Object> answerSchema() {
        Map<String, Object> props = new LinkedHashMap<>();
        props.put("destination", Map.of("type", "string"));
        props.put("screenTitle", Map.of("type", "string"));
        props.put("confidence", Map.of("type", "number"));
        props.put("reason", Map.of("type", "string"));
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("type", "object");
        item.put("properties", props);
        item.put("required", List.of("destination", "screenTitle", "confidence", "reason"));
        item.put("additionalProperties", false);
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Map.of("picks", Map.of("type", "array", "items", item)));
        schema.put("required", List.of("picks"));
        schema.put("additionalProperties", false);
        return schema;
    }

    /** Reads the AI's text; anything off-format means the AI is unusable this time. */
    public static AiDestinationAnswer parse(String text) {
        if (text == null || text.isBlank()) {
            throw new AiUnavailableException("AI answer was empty");
        }
        JsonNode root;
        try {
            root = JsonMapper.builder().build().readTree(AiAnswerParser.stripFence(text.strip()));
        } catch (JacksonException e) {
            throw new AiUnavailableException("AI answer was not JSON");
        }
        JsonNode picks = root == null ? null : root.get("picks");
        if (picks == null || !picks.isArray()) {
            throw new AiUnavailableException("AI answer had no picks array");
        }
        List<AiDestinationAnswer.Pick> result = new ArrayList<>();
        for (JsonNode p : picks) {
            JsonNode destination = p.get("destination");
            JsonNode title = p.get("screenTitle");
            JsonNode confidence = p.get("confidence");
            if (destination == null || !destination.isString() || title == null || !title.isString()
                    || confidence == null || !confidence.isNumber()) {
                throw new AiUnavailableException("AI answer had a pick with missing fields");
            }
            JsonNode reason = p.get("reason");
            result.add(new AiDestinationAnswer.Pick(destination.asString(), title.asString(), confidence.asDouble(),
                    reason != null && reason.isString() ? reason.asString() : ""));
        }
        return new AiDestinationAnswer(List.copyOf(result));
    }

    public String classifySystem() {
        return CLASSIFY_SYSTEM;
    }

    /** The destinations and the person's sentence, which the caller has already masked. */
    public String classifyUser(String maskedText) {
        List<Map<String, Object>> destinations = new ArrayList<>();
        for (Destination d : Destinations.ALL) {
            destinations.add(Map.of("key", d.key(), "description", d.description()));
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("destinations", destinations);
        body.put("sentence", maskedText);
        return jsonMapper.writeValueAsString(body);
    }

    /** {"destination": one of the four keys or "none"}, strict. */
    public Map<String, Object> classifySchema() {
        List<String> keys = new ArrayList<>(Destinations.ALL.stream().map(Destination::key).toList());
        keys.add("none");
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Map.of("destination", Map.of("type", "string", "enum", keys)));
        schema.put("required", List.of("destination"));
        schema.put("additionalProperties", false);
        return schema;
    }

    /** One of the four keys, or null for "none" or anything else. Off-format text means the AI is unusable. */
    public static String parseDestination(String text) {
        if (text == null || text.isBlank()) {
            throw new AiUnavailableException("AI answer was empty");
        }
        JsonNode root;
        try {
            root = JsonMapper.builder().build().readTree(AiAnswerParser.stripFence(text.strip()));
        } catch (JacksonException e) {
            throw new AiUnavailableException("AI answer was not JSON");
        }
        JsonNode destination = root == null ? null : root.get("destination");
        if (destination == null || !destination.isString()) {
            throw new AiUnavailableException("AI answer had no destination");
        }
        return Destinations.find(destination.asString()).map(Destination::key).orElse(null);
    }

    /** Three or more digits in a row, even with separators, become "#". */
    public static String mask(String text) {
        return text == null ? "" : DIGIT_RUN.matcher(text).replaceAll("#");
    }
}
