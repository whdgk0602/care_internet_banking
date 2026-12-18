package com.firststep.mapping;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AppMappingRepository extends JpaRepository<AppMapping, Long> {

    Optional<AppMapping> findFirstByAppIdAndScenarioIdAndStatus(String appId, String scenarioId, MappingStatus status);

    List<AppMapping> findByAppIdAndScenarioIdAndStatus(String appId, String scenarioId, MappingStatus status);
}
