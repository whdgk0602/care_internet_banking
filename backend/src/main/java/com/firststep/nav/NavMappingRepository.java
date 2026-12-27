package com.firststep.nav;

import java.util.List;
import java.util.Optional;

import com.firststep.mapping.MappingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NavMappingRepository extends JpaRepository<NavMapping, Long> {

    @Query("select m.appId from NavMapping m where m.id = :id")
    Optional<String> findAppIdById(@Param("id") long id);

    /** Locks every route mapping of one app so approvals run one at a time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from NavMapping m where m.appId = :appId order by m.id")
    List<NavMapping> findForUpdateByAppId(@Param("appId") String appId);

    List<NavMapping> findByAppIdAndStatusOrderByIdDesc(String appId, MappingStatus status);

    Optional<NavMapping> findFirstByAppIdAndStatus(String appId, MappingStatus status);
}
