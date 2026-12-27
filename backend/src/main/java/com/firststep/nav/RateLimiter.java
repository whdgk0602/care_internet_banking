package com.firststep.nav;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

import org.springframework.stereotype.Component;

/**
 * Keeps the public AI endpoint from running up the AI bill: a few requests a minute per IP and a cap
 * for the whole day. In memory: a restart forgets the counts, which only errs on the generous side.
 */
@Component
public class RateLimiter {

    private static final long MINUTE = 60_000;
    private static final long DAY = 24 * 60 * MINUTE;

    private final int perIpPerMinute;
    private final int perDay;
    private final LongSupplier now;
    private final Map<String, Deque<Long>> recent = new ConcurrentHashMap<>();
    private long dayStart;
    private int dayCount;

    public RateLimiter() {
        this(5, 200, System::currentTimeMillis);
    }

    RateLimiter(int perIpPerMinute, int perDay, LongSupplier now) {
        this.perIpPerMinute = perIpPerMinute;
        this.perDay = perDay;
        this.now = now;
        this.dayStart = now.getAsLong();
    }

    /** True and counted when this IP may ask now; false (and not counted) when over either limit. */
    public synchronized boolean tryAcquire(String ip) {
        long t = now.getAsLong();
        if (t - dayStart >= DAY) {
            dayStart = t;
            dayCount = 0;
        }
        recent.values().forEach(q -> { while (!q.isEmpty() && t - q.peekFirst() >= MINUTE) q.pollFirst(); });
        recent.values().removeIf(Deque::isEmpty);
        Deque<Long> mine = recent.computeIfAbsent(ip, k -> new ArrayDeque<>());
        if (mine.size() >= perIpPerMinute || dayCount >= perDay) {
            if (mine.isEmpty()) {
                recent.remove(ip);
            }
            return false;
        }
        mine.addLast(t);
        dayCount++;
        return true;
    }
}
