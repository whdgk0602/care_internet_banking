package com.firststep.mapping;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "app_mapping")
public class AppMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "app_id", nullable = false)
    private String appId;

    @Column(name = "scenario_id", nullable = false)
    private String scenarioId;

    /** Ordered List<MappingStep> serialized as JSON. */
    @Column(name = "steps_json", nullable = false)
    private String stepsJson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MappingStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MappingSource source;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "approved_at")
    private Instant approvedAt;

    /** Who approved it. Null for mappings approved before this column existed. */
    @Column(name = "approved_by")
    private String approvedBy;

    protected AppMapping() {
    }

    public AppMapping(String appId, String scenarioId, String stepsJson, MappingSource source) {
        this.appId = appId;
        this.scenarioId = scenarioId;
        this.stepsJson = stepsJson;
        this.source = source;
        this.status = MappingStatus.DRAFT;
        this.createdAt = Instant.now();
    }

    public void approve(String approvedBy) {
        this.status = MappingStatus.APPROVED;
        this.approvedAt = Instant.now();
        this.approvedBy = approvedBy;
    }

    public void retire() {
        this.status = MappingStatus.RETIRED;
    }

    public Long getId() { return id; }
    public String getAppId() { return appId; }
    public String getScenarioId() { return scenarioId; }
    public String getStepsJson() { return stepsJson; }
    public MappingStatus getStatus() { return status; }
    public MappingSource getSource() { return source; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getApprovedAt() { return approvedAt; }
    public String getApprovedBy() { return approvedBy; }
}
