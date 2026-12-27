package com.firststep.nav;

import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimiterTest {

    private final AtomicLong now = new AtomicLong(1_000_000);
    private final RateLimiter limiter = new RateLimiter(5, 200, now::get);

    @Test
    void allowsFiveAMinutePerIpAndCountsIpsApart() {
        for (int i = 0; i < 5; i++) {
            assertThat(limiter.tryAcquire("1.1.1.1")).isTrue();
        }
        assertThat(limiter.tryAcquire("1.1.1.1")).isFalse();
        assertThat(limiter.tryAcquire("2.2.2.2")).isTrue();
    }

    @Test
    void anIpMayAskAgainAfterAMinute() {
        for (int i = 0; i < 5; i++) {
            limiter.tryAcquire("1.1.1.1");
        }
        now.addAndGet(60_001);
        assertThat(limiter.tryAcquire("1.1.1.1")).isTrue();
    }

    @Test
    void capsTheWholeDayAcrossIpsAndResetsTheNextDay() {
        for (int i = 0; i < 200; i++) {
            assertThat(limiter.tryAcquire("ip-" + i)).isTrue();
        }
        assertThat(limiter.tryAcquire("someone-new")).isFalse();
        now.addAndGet(24L * 60 * 60 * 1000);
        assertThat(limiter.tryAcquire("someone-new")).isTrue();
    }
}
