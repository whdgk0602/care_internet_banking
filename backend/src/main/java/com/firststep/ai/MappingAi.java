package com.firststep.ai;

import com.firststep.scenario.Scenario;

/**
 * An AI that reads one captured screen and says which scenario intents happen there and on
 * which element. It only proposes: answers are checked, assembled and approved by a person.
 * Any failure (no key, timeout, refusal, bad JSON, quota) is an {@link AiUnavailableException}.
 */
public interface MappingAi {

    AiScreenAnswer mapScreen(Scenario scenario, ScreenForAi screen);

    /** Model name, part of the cache key and the audit row. */
    String model();

    /** Prompt version, part of the cache key: a new prompt never reuses old answers. */
    String promptVersion();
}
