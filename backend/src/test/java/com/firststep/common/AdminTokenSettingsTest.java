package com.firststep.common;

import java.util.List;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Review finding I3: a forgotten ADMIN_TOKEN must stop the app, not fall back to a public value. */
class AdminTokenSettingsTest {

    @Test
    void blankTokenStopsStartup() {
        assertThatThrownBy(() -> AdminTokenSettings.check("", List.of()))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("ADMIN_TOKEN");
        assertThatThrownBy(() -> AdminTokenSettings.check(null, List.of("dev")))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void publicDevTokenIsOnlyAllowedInDevAndTest() {
        assertThatThrownBy(() -> AdminTokenSettings.check("dev-admin", List.of()))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("dev-admin");
        assertThatThrownBy(() -> AdminTokenSettings.check("dev-admin", List.of("prod")))
                .isInstanceOf(IllegalStateException.class);
        assertThatCode(() -> AdminTokenSettings.check("dev-admin", List.of("dev"))).doesNotThrowAnyException();
        assertThatCode(() -> AdminTokenSettings.check("test-admin", List.of("test"))).doesNotThrowAnyException();
    }

    @Test
    void realTokenIsAccepted() {
        assertThatCode(() -> AdminTokenSettings.check("k3v9-long-random-value", List.of())).doesNotThrowAnyException();
    }
}
