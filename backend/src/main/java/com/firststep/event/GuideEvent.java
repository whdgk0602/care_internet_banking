package com.firststep.event;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "guide_event")
public class GuideEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false)
    private UUID sessionId;

    @Column(name = "run_id", nullable = false)
    private UUID runId;

    @Column(name = "scenario_id", nullable = false)
    private String scenarioId;

    @Column(name = "app_id", nullable = false)
    private String appId;

    @Column(nullable = false)
    private String mode;

    @Column(nullable = false)
    private String type;

    @Column(name = "intent_key")
    private String intentKey;

    private String answer;

    /** Menu finding only: how the destination was picked, the off-route screen, or the tap count. */
    private String detail;

    @Column(name = "client_ts", nullable = false)
    private Instant clientTs;

    @Column(name = "received_at", nullable = false)
    private Instant receivedAt;

    protected GuideEvent() {
    }

    public GuideEvent(UUID sessionId, UUID runId, String scenarioId, String appId, String mode, String type,
                      String intentKey, String answer, Instant clientTs, Instant receivedAt) {
        this(sessionId, runId, scenarioId, appId, mode, type, intentKey, answer, null, clientTs, receivedAt);
    }

    public GuideEvent(UUID sessionId, UUID runId, String scenarioId, String appId, String mode, String type,
                      String intentKey, String answer, String detail, Instant clientTs, Instant receivedAt) {
        this.sessionId = sessionId;
        this.runId = runId;
        this.scenarioId = scenarioId;
        this.appId = appId;
        this.mode = mode;
        this.type = type;
        this.intentKey = intentKey;
        this.answer = answer;
        this.detail = detail;
        this.clientTs = clientTs;
        this.receivedAt = receivedAt;
    }

    public static GuideEvent from(EventRequest r, Instant receivedAt) {
        return new GuideEvent(r.sessionId, r.runId, r.scenarioId, r.appId, r.mode.wire(), r.type.wire(), r.intentKey,
                r.answer == null ? null : r.answer.wire(), r.detail, r.clientTs, receivedAt);
    }

    public Long getId() { return id; }
    public UUID getSessionId() { return sessionId; }
    public UUID getRunId() { return runId; }
    public String getScenarioId() { return scenarioId; }
    public String getAppId() { return appId; }
    public String getMode() { return mode; }
    public String getType() { return type; }
    public String getIntentKey() { return intentKey; }
    public String getAnswer() { return answer; }
    public String getDetail() { return detail; }
    public Instant getClientTs() { return clientTs; }
    public Instant getReceivedAt() { return receivedAt; }
}
