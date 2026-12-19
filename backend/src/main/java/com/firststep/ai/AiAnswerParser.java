package com.firststep.ai;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Reads an AI's text answer into {@link AiScreenAnswer}; anything off-format means the AI is unusable this time. */
@Component
public class AiAnswerParser {

    private final JsonMapper jsonMapper;

    public AiAnswerParser(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    public AiScreenAnswer parse(String text) {
        if (text == null || text.isBlank()) {
            throw new AiUnavailableException("AI answer was empty");
        }
        JsonNode root;
        try {
            root = jsonMapper.readTree(stripFence(text.strip()));
        } catch (JacksonException e) {
            throw new AiUnavailableException("AI answer was not JSON");
        }
        JsonNode placements = root == null ? null : root.get("placements");
        if (placements == null || !placements.isArray()) {
            throw new AiUnavailableException("AI answer had no placements array");
        }
        List<AiPlacement> result = new ArrayList<>();
        for (JsonNode p : placements) {
            JsonNode intent = p.get("intentKey");
            JsonNode element = p.get("elementRef");
            JsonNode confidence = p.get("confidence");
            if (intent == null || !intent.isString() || element == null || !element.isString()
                    || confidence == null || !confidence.isNumber()) {
                throw new AiUnavailableException("AI answer had a placement with missing fields");
            }
            JsonNode submit = p.get("submitElementRef");
            JsonNode reason = p.get("reason");
            result.add(new AiPlacement(intent.asString(), element.asString(),
                    submit != null && submit.isString() ? submit.asString() : null,
                    confidence.asDouble(), reason != null && reason.isString() ? reason.asString() : ""));
        }
        return new AiScreenAnswer(List.copyOf(result));
    }

    /** Some free models wrap JSON in a markdown code fence even when asked not to. */
    private static String stripFence(String text) {
        if (!text.startsWith("```")) {
            return text;
        }
        int start = text.indexOf('\n');
        int end = text.lastIndexOf("```");
        return start >= 0 && end > start ? text.substring(start + 1, end) : text;
    }
}
