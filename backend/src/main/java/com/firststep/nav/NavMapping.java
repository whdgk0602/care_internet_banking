package com.firststep.nav;

import java.time.Instant;

import com.firststep.mapping.MappingSource;
import com.firststep.mapping.MappingStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** The routes to the four destinations in one app: a draft until a person approves it. */
@Entity
@Table(name = "nav_mapping")
public class NavMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "app_id", nullable = false)
    private String appId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MappingSource source;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MappingStatus status;

    @Column(name = "routes_json", nullable = false)
    private String routesJson;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(name = "approved_by")
    private String approvedBy;

    protected NavMapping() {
    }

    NavMapping(String appId, MappingSource source, String routesJson) {
        this.appId = appId;
        this.source = source;
        this.status = MappingStatus.DRAFT;
        this.routesJson = routesJson;
        this.createdAt = Instant.now();
    }

    void approve(String by) {
        this.status = MappingStatus.APPROVED;
        this.approvedAt = Instant.now();
        this.approvedBy = by;
    }

    void retire() {
        this.status = MappingStatus.RETIRED;
    }

    public Long getId() { return id; }
    public String getAppId() { return appId; }
    public MappingSource getSource() { return source; }
    public MappingStatus getStatus() { return status; }
    public String getRoutesJson() { return routesJson; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getApprovedAt() { return approvedAt; }
    public String getApprovedBy() { return approvedBy; }
}
