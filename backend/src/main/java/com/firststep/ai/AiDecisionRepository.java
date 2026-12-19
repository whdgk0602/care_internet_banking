package com.firststep.ai;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AiDecisionRepository extends JpaRepository<AiDecision, Long> {

    /** Cache lookup: the latest answer for the same screen structure, scenario, prompt and model. */
    Optional<AiDecision> findFirstByScreenHashAndScenarioIdAndPromptVersionAndModelOrderByIdDesc(
            String screenHash, String scenarioId, String promptVersion, String model);
}
