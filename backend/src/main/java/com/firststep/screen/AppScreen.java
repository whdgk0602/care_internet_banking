package com.firststep.screen;

import java.time.Instant;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One captured screen of a demo app, in the order it was seen. */
@Entity
@Table(name = "app_screen")
public class AppScreen {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "app_id", nullable = false)
    private String appId;

    @Column(nullable = false)
    private int seq;

    /** CHAR(64) in the schema: without the JDBC type, Hibernate validates it as VARCHAR and PostgreSQL refuses to start. */
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "screen_hash", nullable = false, length = 64)
    private String screenHash;

    @Column(nullable = false)
    private String title;

    /** List<SnapshotElement> serialized as JSON. */
    @Column(name = "elements_json", nullable = false)
    private String elementsJson;

    @Column(name = "captured_at", nullable = false)
    private Instant capturedAt;

    @Column(nullable = false)
    private boolean popup;

    @Transient
    private List<SnapshotElement> elements;

    protected AppScreen() {
    }

    AppScreen(String appId, int seq, String screenHash, String title, String elementsJson,
              List<SnapshotElement> elements, boolean popup, Instant capturedAt) {
        this.appId = appId;
        this.seq = seq;
        this.screenHash = screenHash;
        this.title = title;
        this.elementsJson = elementsJson;
        this.elements = elements;
        this.popup = popup;
        this.capturedAt = capturedAt;
    }

    void setElements(List<SnapshotElement> elements) {
        this.elements = elements;
    }

    public Long getId() { return id; }
    public String getAppId() { return appId; }
    public int getSeq() { return seq; }
    public String getScreenHash() { return screenHash; }
    public String getTitle() { return title; }
    public String getElementsJson() { return elementsJson; }
    public List<SnapshotElement> getElements() { return elements; }
    public Instant getCapturedAt() { return capturedAt; }
    public boolean isPopup() { return popup; }
}
