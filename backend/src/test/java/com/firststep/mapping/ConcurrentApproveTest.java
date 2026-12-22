package com.firststep.mapping;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.RepeatedTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/** Review M6: two approvals of the same app and scenario at once must leave exactly one approved mapping. */
@SpringBootTest
@ActiveProfiles("test")
class ConcurrentApproveTest {

    @Autowired
    MappingService service;

    @Autowired
    AppMappingRepository repository;

    private static List<MappingStep> steps() {
        return List.of(
                new MappingStep("id-check-info", "intro", "intro-next", null),
                new MappingStep("login", "login", "login-pin", null),
                new MappingStep("open-transfer", "home", "home-send", null),
                new MappingStep("select-bank", "recipient", "bank-a", null),
                new MappingStep("enter-account", "recipient", "account-input", "recipient-next"),
                new MappingStep("enter-amount", "amount", "amount-input", "amount-next"),
                new MappingStep("confirm", "confirm", "confirm-send", null),
                new MappingStep("enter-pin", "pin", "transfer-pin", null),
                new MappingStep("check-done", "done", "done-ok", null));
    }

    @RepeatedTest(3)
    void simultaneousApprovalsLeaveOneApproved() throws Exception {
        String appId = "race-" + System.nanoTime();
        long first = service.createDraft(appId, "send-allowance", steps(), MappingSource.MANUAL).getId();
        long second = service.createDraft(appId, "send-allowance", steps(), MappingSource.MANUAL).getId();
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            List<Future<?>> done = new ArrayList<>();
            for (long id : List.of(first, second)) {
                done.add(pool.submit(() -> {
                    start.await();
                    service.approve(id);
                    return null;
                }));
            }
            start.countDown();
            for (Future<?> f : done) {
                f.get(20, TimeUnit.SECONDS);
            }
        } finally {
            pool.shutdownNow();
        }

        List<AppMapping> approved = repository.findByAppIdAndScenarioIdAndStatus(appId, "send-allowance", MappingStatus.APPROVED);
        assertThat(approved).hasSize(1);
        assertThat(approved.get(0).getApprovedBy()).isEqualTo("admin");
    }
}
