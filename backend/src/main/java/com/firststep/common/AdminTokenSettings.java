package com.firststep.common;

import java.util.List;
import java.util.Set;

/** Startup rules for the admin token: never blank, and the public dev/test values only in dev or test. */
public final class AdminTokenSettings {

    private static final Set<String> PUBLIC_TOKENS = Set.of("dev-admin", "test-admin");
    private static final Set<String> LOCAL_PROFILES = Set.of("dev", "test");

    private AdminTokenSettings() { }

    static void check(String token, List<String> activeProfiles) {
        if (token == null || token.isBlank()) {
            throw new IllegalStateException("ADMIN_TOKEN must be set (admin endpoints would be unprotected)");
        }
        boolean local = activeProfiles.stream().anyMatch(LOCAL_PROFILES::contains);
        if (PUBLIC_TOKENS.contains(token) && !local) {
            throw new IllegalStateException(
                    "Admin token '" + token + "' is a public dev/test value; set a real ADMIN_TOKEN outside the dev and test profiles");
        }
    }
}
