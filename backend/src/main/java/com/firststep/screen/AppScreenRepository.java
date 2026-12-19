package com.firststep.screen;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppScreenRepository extends JpaRepository<AppScreen, Long> {

    List<AppScreen> findByAppIdOrderBySeq(String appId);

    /** A bulk delete runs at once; a derived delete would be flushed after the new rows and hit UNIQUE (app_id, seq). */
    @Modifying
    @Query("delete from AppScreen s where s.appId = :appId")
    int deleteAllOfApp(@Param("appId") String appId);
}
