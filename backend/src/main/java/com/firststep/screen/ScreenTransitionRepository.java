package com.firststep.screen;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ScreenTransitionRepository extends JpaRepository<ScreenTransitionEntity, Long> {

    /** In capture order: route finding prefers earlier links on ties. */
    List<ScreenTransitionEntity> findByAppIdOrderById(String appId);

    @Modifying
    @Query("delete from ScreenTransitionEntity t where t.appId = :appId")
    int deleteAllOfApp(@Param("appId") String appId);
}
