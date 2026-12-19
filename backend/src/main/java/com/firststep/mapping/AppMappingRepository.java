package com.firststep.mapping;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppMappingRepository extends JpaRepository<AppMapping, Long> {

    @Query("select new com.firststep.mapping.MappingKey(m.appId, m.scenarioId) from AppMapping m where m.id = :id")
    Optional<MappingKey> findKeyById(@Param("id") long id);

    /** Locks every mapping of one app and scenario (SELECT ... FOR UPDATE) so approvals run one at a time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from AppMapping m where m.appId = :appId and m.scenarioId = :scenarioId order by m.id")
    List<AppMapping> findForUpdateByAppIdAndScenarioId(@Param("appId") String appId, @Param("scenarioId") String scenarioId);


    Optional<AppMapping> findFirstByAppIdAndScenarioIdAndStatus(String appId, String scenarioId, MappingStatus status);

    List<AppMapping> findByAppIdAndScenarioIdAndStatus(String appId, String scenarioId, MappingStatus status);
}
