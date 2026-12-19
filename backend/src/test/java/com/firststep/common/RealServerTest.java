package com.firststep.common;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Runs against a real embedded Tomcat. MockMvc answered 400 for these requests while the
 * running server answered 500, and the reviewer could not confirm the token bypass on Tomcat:
 * only a real server settles both.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class RealServerTest {

    private static final String VALID_STEPS = """
            {"steps":[
              {"intentKey":"id-check-info","screen":"intro","elementKey":"intro-next"},
              {"intentKey":"login","screen":"login","elementKey":"login-pin"},
              {"intentKey":"open-transfer","screen":"home","elementKey":"home-send"},
              {"intentKey":"select-bank","screen":"recipient","elementKey":"bank-saessak"},
              {"intentKey":"enter-account","screen":"recipient","elementKey":"account-input","submitElementKey":"recipient-next"},
              {"intentKey":"enter-amount","screen":"amount","elementKey":"amount-input","submitElementKey":"amount-next"},
              {"intentKey":"confirm","screen":"confirm","elementKey":"confirm-send"},
              {"intentKey":"enter-pin","screen":"pin","elementKey":"transfer-pin"},
              {"intentKey":"check-done","screen":"done","elementKey":"done-ok"}]}""";

    @LocalServerPort
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private int send(String method, String rawPath, String json, String token) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + rawPath))
                .header("Content-Type", "application/json");
        if (token != null) b.header("X-Admin-Token", token);
        b.method(method, json == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(json));
        return http.send(b.build(), HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    // Review finding C1 on real Tomcat
    @Test
    void tokenBypassUrlsAreRejected() throws Exception {
        assertThat(send("GET", "/api/metrics;x=1/scenarios/send-allowance?appId=practice-bank", null, null)).isEqualTo(401);
        assertThat(send("GET", "/api/%6Detrics/scenarios/send-allowance?appId=practice-bank", null, null)).isEqualTo(401);
        assertThat(send("POST", "/api/mappings;x=1/1/approve", null, null)).isEqualTo(401);
        assertThat(send("GET", "/api/metrics/scenarios/send-allowance?appId=practice-bank", null, "test-admin")).isEqualTo(200);
    }

    // Review finding M5
    @Test
    void nullEventIs400() throws Exception {
        assertThat(send("POST", "/api/events", "[null]", null)).isEqualTo(400);
    }

    @Test
    void nullMappingStepIs400() throws Exception {
        assertThat(send("POST", "/api/apps/real-null/scenarios/send-allowance/mappings", "{\"steps\":[null]}", "test-admin"))
                .isEqualTo(400);
    }

    @Test
    void appIdLongerThanTheColumnIs400() throws Exception {
        assertThat(send("POST", "/api/apps/" + "a".repeat(51) + "/scenarios/send-allowance/mappings", VALID_STEPS, "test-admin"))
                .isEqualTo(400);
    }
}
