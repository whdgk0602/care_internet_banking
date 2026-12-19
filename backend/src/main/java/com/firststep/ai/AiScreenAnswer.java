package com.firststep.ai;

import java.util.List;

/** Everything the AI placed on one screen (empty when no intent happens there). */
public record AiScreenAnswer(List<AiPlacement> placements) {
}
