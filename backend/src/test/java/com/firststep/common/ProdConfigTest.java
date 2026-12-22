package com.firststep.common;

import java.io.IOException;

import org.junit.jupiter.api.Test;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.env.PropertySource;
import org.springframework.core.io.ClassPathResource;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The deployed app (prod profile on Render) reads the database only from the environment, with
 * no localhost fallback, so a missing setting stops startup instead of connecting somewhere wrong.
 * Reads the YAML files directly: no database needed.
 */
class ProdConfigTest {

    @Test
    void prodTakesTheDatabaseOnlyFromTheEnvironment() throws IOException {
        PropertySource<?> prod = load("application-prod.yml");
        assertThat(prod.getProperty("spring.datasource.url")).hasToString("${DATABASE_URL}");
        assertThat(prod.getProperty("spring.datasource.username")).hasToString("${DATABASE_USERNAME}");
        assertThat(prod.getProperty("spring.datasource.password")).hasToString("${DATABASE_PASSWORD}");
    }

    @Test
    void prodKeepsTheConnectionPoolSmall() throws IOException {
        PropertySource<?> prod = load("application-prod.yml");
        assertThat(prod.getProperty("spring.datasource.hikari.maximum-pool-size")).hasToString("3");
        assertThat(prod.getProperty("spring.datasource.hikari.minimum-idle")).hasToString("0");
    }

    @Test
    void listensOnThePortTheHostGives() throws IOException {
        assertThat(load("application.yml").getProperty("server.port")).hasToString("${PORT:8080}");
    }

    private static PropertySource<?> load(String name) throws IOException {
        ClassPathResource resource = new ClassPathResource(name);
        assertThat(resource.exists()).as(name + " exists").isTrue();
        return new YamlPropertySourceLoader().load(name, resource).get(0);
    }
}
