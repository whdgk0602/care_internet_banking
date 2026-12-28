package com.firststep.ai;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Audit row for one AI answer about one screen: what it was shown (structure only), what it said,
 * which model and prompt, and which draft mapping first used it. Also the cache of AI answers.
 */
@Entity
@Table(name = "ai_decision")
public class AiDecision {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "app_id", nullable = false)
    private String appId;

    @Column(name = "scenario_id", nullable = false)
    private String scenarioId;

    /**
     * The cache key: SHA-256 of the screen's title and structure hash (see AiMappingService.cacheKeyOf).
     * CHAR(64) in the schema: without the JDBC type PostgreSQL schema validation fails (see Task 5).
     */
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "screen_hash", nullable = false, length = 64)
    private String screenHash;

    @Column(nullable = false)
    private String model;

    @Column(name = "prompt_version", nullable = false)
    private String promptVersion;

    @Column(name = "input_summary", nullable = false)
    private String inputSummary;

    @Column(name = "output_json", nullable = false)
    private String outputJson;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "mapping_id")
    private Long mappingId;

    protected AiDecision() {
    }

    public AiDecision(String appId, String scenarioId, String screenHash, String model, String promptVersion,
               String inputSummary, String outputJson) {
        this.appId = appId;
        this.scenarioId = scenarioId;
        this.screenHash = screenHash;
        this.model = model;
        this.promptVersion = promptVersion;
        this.inputSummary = inputSummary;
        this.outputJson = outputJson;
        this.createdAt = Instant.now();
    }

    void linkTo(long mappingId) {
        this.mappingId = mappingId;
    }

    public Long getId() { return id; }
    public String getAppId() { return appId; }
    public String getScenarioId() { return scenarioId; }
    public String getScreenHash() { return screenHash; }
    public String getModel() { return model; }
    public String getPromptVersion() { return promptVersion; }
    public String getInputSummary() { return inputSummary; }
    public String getOutputJson() { return outputJson; }
    public Instant getCreatedAt() { return createdAt; }
    public Long getMappingId() { return mappingId; }
}
