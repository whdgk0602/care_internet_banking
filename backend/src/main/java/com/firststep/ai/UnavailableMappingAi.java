package com.firststep.ai;

import com.firststep.scenario.Scenario;
import org.springframework.stereotype.Component;

/** Placeholder until a real AI adapter exists (Task 8): every request is "AI unavailable" (503). */
@Component
class UnavailableMappingAi implements MappingAi {

    @Override
    public AiScreenAnswer mapScreen(Scenario scenario, ScreenForAi screen) {
        throw new AiUnavailableException("No AI is configured");
    }

    @Override
    public String model() {
        return "none";
    }

    @Override
    public String promptVersion() {
        return "none";
    }
}
