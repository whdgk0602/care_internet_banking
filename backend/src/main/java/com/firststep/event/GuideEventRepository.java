package com.firststep.event;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface GuideEventRepository extends JpaRepository<GuideEvent, Long> {

    List<GuideEvent> findByScenarioIdAndAppId(String scenarioId, String appId);
}
