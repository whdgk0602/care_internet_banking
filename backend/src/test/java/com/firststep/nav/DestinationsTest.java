package com.firststep.nav;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DestinationsTest {

    @Test
    void destinationsMatchTheFrontendKeysInOrder() {
        assertThat(Destinations.ALL).extracting(Destination::key).containsExactly("transfer", "balance", "history", "bills");
        assertThat(Destinations.ALL).extracting(Destination::label).containsExactly("돈 보내기", "잔액 보기", "거래내역 보기", "공과금 내기");
        assertThat(Destinations.ALL).allSatisfy(d -> assertThat(d.description()).isNotBlank());
    }

    @Test
    void looksUpByKey() {
        assertThat(Destinations.find("history")).map(Destination::label).contains("거래내역 보기");
        assertThat(Destinations.find("loan")).isEmpty();
    }
}
