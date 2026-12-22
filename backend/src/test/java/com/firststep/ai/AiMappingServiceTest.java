package com.firststep.ai;

import java.util.List;
import java.util.Map;

import com.firststep.mapping.AppMapping;
import com.firststep.mapping.AppMappingRepository;
import com.firststep.mapping.MappingSource;
import com.firststep.mapping.MappingStatus;
import com.firststep.scenario.Scenario;
import com.firststep.screen.ScreenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static com.firststep.ai.AiFixtures.dotoriAnswers;
import static com.firststep.ai.AiFixtures.dotoriScreens;
import static com.firststep.ai.AiFixtures.place;
import static com.firststep.ai.AiFixtures.practiceAnswersSevenRight;
import static com.firststep.ai.AiFixtures.practiceScreens;
import static com.firststep.ai.AiFixtures.with;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
class AiMappingServiceTest {

    private static final String SCENARIO = "send-allowance";

    @MockitoBean
    MappingAi ai;

    @Autowired
    AiMappingService service;

    @Autowired
    ScreenService screens;

    @Autowired
    AiDecisionRepository decisions;

    @Autowired
    AppMappingRepository mappings;

    @BeforeEach
    void setUp() {
        // The cache is keyed by screen structure, not app: start each test with an empty cache.
        decisions.deleteAll();
        when(ai.model()).thenReturn("fake-model");
        when(ai.promptVersion()).thenReturn("test-v1");
    }

    private void answerWith(Map<String, List<AiPlacement>> byTitle) {
        when(ai.mapScreen(any(Scenario.class), any(ScreenForAi.class)))
                .thenAnswer(inv -> new AiScreenAnswer(byTitle.getOrDefault(((ScreenForAi) inv.getArgument(1)).title(), List.of())));
    }

    private static List<String> keys(AiMappingResult result) {
        return result.steps().stream().map(AiMappingResult.AiStep::intentKey).toList();
    }

    @Test
    void buildsADraftInScreenOrderAndLinksTheAuditRows() {
        screens.replace("ai-ok", dotoriScreens());
        answerWith(dotoriAnswers());

        AiMappingResult result = service.generate("ai-ok", SCENARIO);

        assertThat(result.errors()).isEmpty();
        assertThat(result.mappingId()).isNotNull();
        assertThat(keys(result)).containsExactly("id-check-info", "login", "open-transfer", "enter-amount",
                "select-bank", "enter-account", "confirm", "enter-pin", "check-done");
        assertThat(result.steps().get(3).submitElementKey()).isEqualTo("@button:다음");
        assertThat(result.steps().get(3).screen()).isEqualTo("얼마를 보낼까요?");
        assertThat(result.aiCalls()).isEqualTo(8);
        assertThat(result.cacheHits()).isZero();

        AppMapping draft = mappings.findById(result.mappingId()).orElseThrow();
        assertThat(draft.getSource()).isEqualTo(MappingSource.AI);
        assertThat(draft.getStatus()).isEqualTo(MappingStatus.DRAFT);
        assertThat(decisions.findAll()).hasSize(8).allSatisfy(d -> {
            assertThat(d.getMappingId()).isEqualTo(result.mappingId());
            assertThat(d.getModel()).isEqualTo("fake-model");
            assertThat(d.getPromptVersion()).isEqualTo("test-v1");
        });
    }

    @Test
    void secondRequestForTheSameScreensUsesTheCache() {
        screens.replace("ai-cache", dotoriScreens());
        answerWith(dotoriAnswers());

        service.generate("ai-cache", SCENARIO);
        AiMappingResult second = service.generate("ai-cache", SCENARIO);

        assertThat(second.aiCalls()).isZero();
        assertThat(second.cacheHits()).isEqualTo(8);
        assertThat(second.mappingId()).isNotNull();
        verify(ai, times(8)).mapScreen(any(), any());
    }

    @Test
    void doesNotReuseAnAnswerForASameLookingScreenWithAnotherTitle() {
        // Same buttons, different meaning: the AI reads the title too, so its answer must not carry over.
        screens.replace("ai-title-a", dotoriScreens());
        answerWith(dotoriAnswers());
        service.generate("ai-title-a", SCENARIO);

        List<com.firststep.screen.ScreenSnapshot> retitled = dotoriScreens().stream()
                .map(s -> new com.firststep.screen.ScreenSnapshot("다른 앱 · " + s.title(), s.elements()))
                .toList();
        screens.replace("ai-title-b", retitled);
        AiMappingResult second = service.generate("ai-title-b", SCENARIO);

        assertThat(second.cacheHits()).isZero();
        assertThat(second.aiCalls()).isEqualTo(8);
    }

    @Test
    void dropsInventedElementsAndIntentsAndRefusesADraftWhenAnIntentIsMissing() {
        screens.replace("ai-hallucinate", dotoriScreens());
        answerWith(with(dotoriAnswers(), "이체 비밀번호 입력",
                place("enter-pin", "@field:없는 칸", 0.99),
                place("transfer-everything", "@field:이체 비밀번호", 0.99)));
        long before = mappings.count();

        AiMappingResult result = service.generate("ai-hallucinate", SCENARIO);

        assertThat(result.mappingId()).isNull();
        assertThat(result.errors()).contains("Missing intent: enter-pin");
        assertThat(keys(result)).doesNotContain("enter-pin", "transfer-everything");
        assertThat(mappings.count()).isEqualTo(before);
    }

    @Test
    void dropsOnlyTheSubmitWhenTheSubmitButtonIsNotOnTheScreen() {
        screens.replace("ai-submit", dotoriScreens());
        answerWith(with(dotoriAnswers(), "얼마를 보낼까요?", place("enter-amount", "@field:보낼 금액", "@button:없는 버튼", 0.95)));

        AiMappingResult result = service.generate("ai-submit", SCENARIO);

        AiMappingResult.AiStep amount = result.steps().stream().filter(s -> s.intentKey().equals("enter-amount")).findFirst().orElseThrow();
        assertThat(amount.elementKey()).isEqualTo("@field:보낼 금액");
        assertThat(amount.submitElementKey()).isNull();
    }

    @Test
    void dropsOnlyAStraySubmitOnATapIntent() {
        // A tap step never has a submit: drop the stray submit, not the whole draft (review M2).
        screens.replace("ai-tap-submit", dotoriScreens());
        answerWith(with(dotoriAnswers(), "안녕하세요!", place("open-transfer", "@button:이체", "@button:홈", 0.95)));

        AiMappingResult result = service.generate("ai-tap-submit", SCENARIO);

        assertThat(result.errors()).isEmpty();
        AiMappingResult.AiStep open = result.steps().stream().filter(s -> s.intentKey().equals("open-transfer")).findFirst().orElseThrow();
        assertThat(open.submitElementKey()).isNull();
    }

    @Test
    void neverLetsTwoIntentsShareOneElement() {
        // Two steps on one element would leave a senior stuck on the second (review M3): keep the
        // more confident one; the other goes missing and no draft is made.
        screens.replace("ai-shared", dotoriScreens());
        Map<String, List<AiPlacement>> answers = with(dotoriAnswers(), "어디로 보낼까요?",
                place("select-bank", "@button:새싹은행", 0.96),
                place("enter-account", "@button:새싹은행", 0.7));
        answerWith(answers);

        AiMappingResult result = service.generate("ai-shared", SCENARIO);

        assertThat(result.mappingId()).isNull();
        assertThat(result.errors()).contains("Missing intent: enter-account");
        assertThat(result.steps()).filteredOn(s -> s.elementKey().equals("@button:새싹은행")).hasSize(1);
    }

    @Test
    void storesALongModelName() {
        // Some OpenRouter model ids are longer than 50 characters (review M1).
        when(ai.model()).thenReturn("cognitivecomputations/dolphin-mistral-24b-venice-edition:free-extra");
        screens.replace("ai-long-model", dotoriScreens());
        answerWith(dotoriAnswers());

        AiMappingResult result = service.generate("ai-long-model", SCENARIO);

        assertThat(result.mappingId()).isNotNull();
    }

    @Test
    void dropsConfidenceOutsideZeroToOne() {
        screens.replace("ai-confidence", dotoriScreens());
        answerWith(with(dotoriAnswers(), "이대로 보낼까요?", place("confirm", "@button:보내기", 1.5)));

        AiMappingResult result = service.generate("ai-confidence", SCENARIO);

        assertThat(result.errors()).contains("Missing intent: confirm");
    }

    @Test
    void keepsTheMoreConfidentScreenWhenTwoScreensClaimOneIntent() {
        screens.replace("ai-conflict", dotoriScreens());
        answerWith(with(dotoriAnswers(), "본인확인 안내",
                place("id-check-info", "@button:시작하기", 0.98),
                place("open-transfer", "@button:시작하기", 0.5)));

        AiMappingResult result = service.generate("ai-conflict", SCENARIO);

        AiMappingResult.AiStep open = result.steps().stream().filter(s -> s.intentKey().equals("open-transfer")).findFirst().orElseThrow();
        assertThat(open.screen()).isEqualTo("안녕하세요!");
        assertThat(open.elementKey()).isEqualTo("@button:이체");
        assertThat(result.mappingId()).isNotNull();
    }

    @Test
    void handsOffUnsureMoneyStepsOnly() {
        screens.replace("ai-handoff", dotoriScreens());
        Map<String, List<AiPlacement>> answers = with(dotoriAnswers(), "이대로 보낼까요?", place("confirm", "@button:보내기", 0.7));
        answerWith(with(answers, "손주님에게 #원을 보냈어요", place("check-done", "@button:확인", 0.5)));

        AiMappingResult result = service.generate("ai-handoff", SCENARIO);

        Map<String, Boolean> handoff = result.steps().stream()
                .collect(java.util.stream.Collectors.toMap(AiMappingResult.AiStep::intentKey, AiMappingResult.AiStep::handoff));
        assertThat(handoff.get("confirm")).isTrue();
        assertThat(handoff.get("check-done")).isFalse();
        assertThat(handoff.get("enter-pin")).isFalse();
        assertThat(result.steps().stream().filter(s -> s.intentKey().equals("confirm")).findFirst().orElseThrow().moneyCritical()).isTrue();
    }

    @Test
    void scoresAgainstTheManualMappingAndNeverShowsGuideKeysToTheAi() {
        screens.replace("practice-bank", practiceScreens());
        answerWith(practiceAnswersSevenRight());

        AiMappingResult result = service.generate("practice-bank", SCENARIO);

        assertThat(result.accuracy()).isEqualTo(new AiMappingResult.Accuracy(7, 9));
        ArgumentCaptor<ScreenForAi> sent = ArgumentCaptor.forClass(ScreenForAi.class);
        verify(ai, atLeastOnce()).mapScreen(any(), sent.capture());
        String everythingSent = sent.getAllValues().toString();
        assertThat(everythingSent).contains("@button:보내기").doesNotContain("home-send", "bank-saessak", "intro-next", "guideKey");
    }

    @Test
    void hasNoAccuracyWithoutAManualMapping() {
        screens.replace("ai-noscore", dotoriScreens());
        answerWith(dotoriAnswers());

        assertThat(service.generate("ai-noscore", SCENARIO).accuracy()).isNull();
    }
}
