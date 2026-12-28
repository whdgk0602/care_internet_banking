package com.firststep.screen;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One captured link between two screens of a demo app: the app's map, used to find routes. */
@Entity
@Table(name = "screen_transition")
public class ScreenTransitionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "app_id", nullable = false)
    private String appId;

    @Column(name = "from_seq", nullable = false)
    private int fromSeq;

    @Column(name = "element_ref", nullable = false)
    private String elementRef;

    @Column(name = "to_seq", nullable = false)
    private int toSeq;

    protected ScreenTransitionEntity() {
    }

    ScreenTransitionEntity(String appId, ScreenTransition t) {
        this.appId = appId;
        this.fromSeq = t.from();
        this.elementRef = t.elementRef();
        this.toSeq = t.to();
    }

    public ScreenTransition toTransition() {
        return new ScreenTransition(fromSeq, elementRef, toSeq);
    }
}
