package com.firststep.metrics;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.firststep.event.GuideEvent;
import com.firststep.event.GuideEventRepository;
import com.firststep.mapping.MappingService;
import com.firststep.mapping.MappingSource;
import com.firststep.mapping.MappingStep;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class MetricsServiceTest {

    private static final String SCENARIO = "send-allowance";
    private static final String APP = "metrics-bank";

    @Autowired MetricsService metrics;
    @Autowired GuideEventRepository events;
    @Autowired MappingService mappings;

    private final UUID session = UUID.randomUUID();

    @BeforeEach
    void approveAmountFirstMapping() {
        List<MappingStep> steps = List.of(
                new MappingStep("id-check-info", "intro", "intro-next", null),
                new MappingStep("login", "login", "login-pin", null),
                new MappingStep("open-transfer", "home", "home-send", null),
                new MappingStep("enter-amount", "amount", "amount-input", "amount-next"),
                new MappingStep("select-bank", "recipient", "bank-a", null),
                new MappingStep("enter-account", "recipient", "account-input", "recipient-next"),
                new MappingStep("confirm", "confirm", "confirm-send", null),
                new MappingStep("enter-pin", "pin", "transfer-pin", null),
                new MappingStep("check-done", "done", "done-ok", null));
        mappings.approve(mappings.createDraft(APP, SCENARIO, steps, MappingSource.MANUAL).getId());
    }

    private void save(UUID run, String mode, String type, String intentKey, String answer) {
        events.save(new GuideEvent(session, run, SCENARIO, APP, mode, type, intentKey, answer, Instant.now(), Instant.now()));
    }

    private UUID run(String mode, String... types) {
        UUID run = UUID.randomUUID();
        for (String type : types) {
            save(run, mode, type, null, null);
        }
        return run;
    }

    @Test
    void countsCompletionsByModeAndHelp() {
        run("guide", "run_started", "scenario_completed");
        run("solo", "run_started", "scenario_completed");
        run("solo", "run_started", "help_requested", "scenario_completed");
        run("solo", "run_started", "abandoned");

        ScenarioMetrics m = metrics.compute(SCENARIO, APP);

        assertThat(m.runs()).isEqualTo(4);
        assertThat(m.guideCompleted()).isEqualTo(1);
        assertThat(m.soloCompletedWithoutHelp()).isEqualTo(1);
        assertThat(m.soloCompletedWithHelp()).isEqualTo(1);
    }

    @Test
    void soloRunThatWentBackToTheGuideCountsAsHelped() {
        // Review finding I1: "가이드로 돌아가기" emits no event; later events carry mode "guide".
        UUID run = UUID.randomUUID();
        save(run, "solo", "run_started", null, null);
        save(run, "solo", "step_started", "id-check-info", null);
        save(run, "guide", "step_completed", "id-check-info", null);
        save(run, "guide", "scenario_completed", null, null);

        ScenarioMetrics m = metrics.compute(SCENARIO, APP);

        assertThat(m.soloCompletedWithoutHelp()).isZero();
        assertThat(m.soloCompletedWithHelp()).isEqualTo(1);
        assertThat(m.guideCompleted()).isZero();
    }

    @Test
    void runModeComesFromRunStartedNotFromWhicheverEventIsFirst() {
        UUID run = UUID.randomUUID();
        save(run, "guide", "scenario_completed", null, null); // stored before run_started
        save(run, "guide", "run_started", null, null);

        assertThat(metrics.compute(SCENARIO, APP).guideCompleted()).isEqualTo(1);
    }

    @Test
    void duplicateCompletionInOneRunCountsOnce() {
        run("guide", "run_started", "scenario_completed", "scenario_completed");
        assertThat(metrics.compute(SCENARIO, APP).guideCompleted()).isEqualTo(1);
    }

    @Test
    void countsWrongTapsPerStep() {
        UUID r = run("guide", "run_started");
        save(r, "guide", "wrong_tap", "confirm", null);
        save(r, "guide", "wrong_tap", "confirm", null);
        save(r, "guide", "wrong_tap", "confirm", null);

        StepMetric confirm = stepOf(metrics.compute(SCENARIO, APP), "confirm");
        assertThat(confirm.wrongTaps()).isEqualTo(3);
    }

    @Test
    void countsStartedAndCompletedRunsPerStep() {
        UUID a = run("guide", "run_started");
        save(a, "guide", "step_started", "login", null);
        save(a, "guide", "step_completed", "login", null);
        UUID b = run("solo", "run_started");
        save(b, "solo", "step_started", "login", null);

        StepMetric login = stepOf(metrics.compute(SCENARIO, APP), "login");
        assertThat(login.started()).isEqualTo(2);
        assertThat(login.completed()).isEqualTo(1);
    }

    @Test
    void countsAnswersIncludingZeros() {
        UUID r = run("solo", "run_started");
        save(r, "solo", "intent_answer", null, "yes");
        save(r, "solo", "intent_answer", null, "yes");
        save(r, "solo", "intent_answer", null, "unsure");

        assertThat(metrics.compute(SCENARIO, APP).answers())
                .isEqualTo(Map.of("yes", 2L, "not_yet", 0L, "unsure", 1L));
    }

    @Test
    void stepsFollowApprovedMappingOrderAndIncludeZeros() {
        List<String> order = metrics.compute(SCENARIO, APP).steps().stream().map(StepMetric::intentKey).toList();
        assertThat(order).containsExactly("id-check-info", "login", "open-transfer", "enter-amount", "select-bank",
                "enter-account", "confirm", "enter-pin", "check-done");
    }

    @Test
    void ignoresEventsFromOtherApps() {
        events.save(new GuideEvent(session, UUID.randomUUID(), SCENARIO, "other-bank", "guide", "run_started",
                null, null, Instant.now(), Instant.now()));
        assertThat(metrics.compute(SCENARIO, APP).runs()).isZero();
    }

    private static StepMetric stepOf(ScenarioMetrics m, String key) {
        return m.steps().stream().filter(s -> s.intentKey().equals(key)).findFirst().orElseThrow();
    }

    private static final Instant T0 = Instant.parse("2026-12-27T10:00:00Z");

    private void nav(UUID run, String type, String destination, String detail, int second) {
        events.save(new GuideEvent(session, run, "find-menu", "neulbom-bank", "guide", type, destination, null, detail,
                T0.plusSeconds(second), Instant.now()));
    }

    private void navRun(String destination, String method, Integer arrivedAt, String taps, String... middle) {
        UUID run = UUID.randomUUID();
        nav(run, "nav_started", destination, method, 0);
        for (String type : middle) {
            nav(run, type, destination, type.equals("nav_off_path") ? "상품" : null, 1);
        }
        if (arrivedAt != null) {
            nav(run, "nav_arrived", destination, taps, arrivedAt);
        }
    }

    private NavMetrics of(List<NavMetrics> all, String destination) {
        return all.stream().filter(m -> m.destination().equals(destination)).findFirst().orElseThrow();
    }

    @Test
    void computesArrivalRateAndMedians() {
        navRun("history", "button", 20, "3");
        navRun("history", "keyword", 40, "5");
        navRun("history", "button", 30, "4");
        navRun("history", "ai", null, null);

        List<NavMetrics> all = metrics.navigation("neulbom-bank");

        assertThat(all).extracting(NavMetrics::destination).containsExactly("transfer", "balance", "history", "bills");
        NavMetrics history = of(all, "history");
        assertThat(history.started()).isEqualTo(4);
        assertThat(history.arrived()).isEqualTo(3);
        assertThat(history.medianSeconds()).isEqualTo(30.0);
        assertThat(history.medianTaps()).isEqualTo(4.0);
        assertThat(history.byMethod()).isEqualTo(Map.of("button", 2L, "keyword", 1L, "ai", 1L));
        NavMetrics balance = of(all, "balance");
        assertThat(balance.started()).isZero();
        assertThat(balance.medianSeconds()).isNull();
        assertThat(balance.recoveredRate()).isNull();
    }

    @Test
    void countsRecoveredOverOffPath() {
        navRun("transfer", "button", 50, "6", "nav_off_path", "nav_recovered", "nav_off_path", "nav_recovered");
        navRun("transfer", "button", null, null, "nav_off_path", "nav_abandoned");
        navRun("transfer", "keyword", 10, "1");

        NavMetrics transfer = of(metrics.navigation("neulbom-bank"), "transfer");

        assertThat(transfer.avgOffPath()).isEqualTo(1.0);
        assertThat(transfer.recoveredRate()).isEqualTo(0.5);
        assertThat(transfer.medianSeconds()).isEqualTo(30.0);
        assertThat(transfer.medianTaps()).isEqualTo(3.5);
    }

    @Test
    void ignoresOtherAppsAndScenarios() {
        UUID other = UUID.randomUUID();
        events.save(new GuideEvent(session, other, "find-menu", "other-bank", "guide", "nav_started", "bills", null, "button", T0, Instant.now()));
        assertThat(of(metrics.navigation("neulbom-bank"), "bills").started()).isZero();
    }
}
