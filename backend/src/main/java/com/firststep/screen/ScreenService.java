package com.firststep.screen;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class ScreenService {

    private static final TypeReference<List<SnapshotElement>> ELEMENT_LIST = new TypeReference<>() { };

    private final AppScreenRepository repository;
    private final ScreenTransitionRepository transitions;
    private final ScreenValidator validator;
    private final JsonMapper jsonMapper;

    public ScreenService(AppScreenRepository repository, ScreenTransitionRepository transitions,
                         ScreenValidator validator, JsonMapper jsonMapper) {
        this.repository = repository;
        this.transitions = transitions;
        this.validator = validator;
        this.jsonMapper = jsonMapper;
    }

    /** Replaces every stored screen of the app with these, in order. Returns how many were stored. */
    @Transactional
    public int replace(String appId, List<ScreenSnapshot> screens) {
        return replace(appId, screens, List.of());
    }

    /** Replaces the app's screens and the links between them (the app's map). Returns how many screens were stored. */
    @Transactional
    public int replace(String appId, List<ScreenSnapshot> screens, List<ScreenTransition> links) {
        List<ScreenTransition> safeLinks = links == null ? List.of() : links;
        List<String> errors = validator.validate(appId, screens, safeLinks);
        if (!errors.isEmpty()) {
            throw new InvalidScreensException(errors);
        }
        repository.deleteAllOfApp(appId);
        transitions.deleteAllOfApp(appId);
        Instant now = Instant.now();
        for (int seq = 0; seq < screens.size(); seq++) {
            ScreenSnapshot s = screens.get(seq);
            repository.save(new AppScreen(appId, seq, hashOf(s), s.title(),
                    jsonMapper.writeValueAsString(s.elements()), s.elements(), s.isPopup(), now));
        }
        safeLinks.stream().distinct().forEach(t -> transitions.save(new ScreenTransitionEntity(appId, t)));
        return screens.size();
    }

    /** The app's captured links between screens, in capture order. */
    @Transactional(readOnly = true)
    public List<ScreenTransition> transitions(String appId) {
        return transitions.findByAppIdOrderById(appId).stream().map(ScreenTransitionEntity::toTransition).toList();
    }

    @Transactional(readOnly = true)
    public List<AppScreen> list(String appId) {
        List<AppScreen> screens = repository.findByAppIdOrderBySeq(appId);
        screens.forEach(s -> s.setElements(jsonMapper.readValue(s.getElementsJson(), ELEMENT_LIST)));
        return screens;
    }

    /**
     * Identity of a screen's structure for caching AI answers: SHA-256 of its sorted refs joined by
     * newlines. The title is left out, so a reworded heading over the same buttons is the same screen.
     */
    public String hashOf(ScreenSnapshot screen) {
        String joined = String.join("\n", screen.elements().stream().map(SnapshotElement::ref).sorted().toList());
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(joined.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }
}
