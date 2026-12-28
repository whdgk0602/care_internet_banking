package com.firststep.nav;

import java.util.List;

import com.firststep.ai.ScreenForAi;

/**
 * An AI that reads an app's screens and says which screen each destination is (meaning only: the
 * route itself comes from the captured map). It only proposes; a person approves. Any failure is an
 * {@link com.firststep.ai.AiUnavailableException}.
 */
public interface DestinationAi {

    AiDestinationAnswer findDestinations(List<ScreenForAi> screens);

    /** Model name, part of the cache key and the audit row. */
    String model();

    /** Prompt version, part of the cache key. */
    String promptVersion();
}
