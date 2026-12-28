package com.firststep.nav;

import java.util.List;

import com.firststep.ai.AiDecisionRepository;
import com.firststep.ai.NoScreensException;
import com.firststep.ai.ScreenForAi;
import com.firststep.mapping.MappingStatus;
import com.firststep.screen.ScreenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static com.firststep.nav.NavFixtures.links;
import static com.firststep.nav.NavFixtures.pick;
import static com.firststep.nav.NavFixtures.rightAnswer;
import static com.firststep.nav.NavFixtures.screens;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
class NavMappingServiceTest {

    @MockitoBean
    DestinationAi ai;

    @Autowired
    NavMappingService service;

    @Autowired
    ScreenService screenService;

    @Autowired
    AiDecisionRepository decisions;

    @Autowired
    NavMappingRepository mappings;

    @BeforeEach
    void setUp() {
        decisions.deleteAll();
        mappings.deleteAll();
        when(ai.model()).thenReturn("fake-model");
        when(ai.promptVersion()).thenReturn("nav-test");
    }

    private void answer(AiDestinationAnswer answer) {
        when(ai.findDestinations(anyList())).thenReturn(answer);
    }

    @Test
    void buildsRoutesForAllFour() {
        screenService.replace("nav-all", screens(), links());
        answer(rightAnswer());

        NavMappingResult result = service.generate("nav-all");

        assertThat(result.id()).isNotNull();
        assertThat(result.missing()).isEmpty();
        assertThat(result.aiCalls()).isEqualTo(1);
        assertThat(result.routes()).extracting(NavRoute::destination).containsExactly("transfer", "balance", "history", "bills");
        assertThat(result.routes().get(2).steps()).containsExactly(
                new NavStep("홈", "@button:조회"), new NavStep("조회", "@button:입출금내역"));
        assertThat(result.routes().get(2).confidence()).isEqualTo(0.92);
        assertThat(result.routes().get(2).reason()).isEqualTo("fake");
        assertThat(mappings.findById(result.id())).get().extracting(NavMapping::getStatus).isEqualTo(MappingStatus.DRAFT);
    }

    @Test
    void showsTheAiOnlyOneVisibleCopyOfEachScreenWithoutPopupsOrEmptyScreens() {
        screenService.replace("nav-visible", screens(), links());
        answer(rightAnswer());
        service.generate("nav-visible");
        verify(ai).findDestinations(org.mockito.ArgumentMatchers.argThat((List<ScreenForAi> list) ->
                list.size() == 7 && list.stream().noneMatch(s -> s.title().equals("이벤트 안내") || s.title().equals(NavFixtures.EMPTY))));
    }

    @Test
    void rejectsATitleNotCaptured() {
        screenService.replace("nav-made-up", screens(), links());
        answer(new AiDestinationAnswer(List.of(pick("transfer", "이체하기", 0.9), pick("balance", "잔액조회", 0.9),
                pick("history", "입출금내역", 0.9), pick("bills", "지로/공과금", 0.9))));

        NavMappingResult result = service.generate("nav-made-up");

        assertThat(result.id()).isNull();
        assertThat(result.missing()).containsExactly(new NavMappingResult.Missing("balance", "수집한 화면에 없는 제목"));
        assertThat(mappings.count()).isZero();
    }

    @Test
    void rejectsADestinationWithoutRoute() {
        // 지로/공과금 was captured, but no captured link leads there.
        screenService.replace("nav-no-way", screens(), links().subList(0, 5));
        answer(rightAnswer());

        NavMappingResult result = service.generate("nav-no-way");

        assertThat(result.id()).isNull();
        assertThat(result.missing()).extracting(NavMappingResult.Missing::destination).containsExactly("balance", "bills");
        assertThat(result.missing()).extracting(NavMappingResult.Missing::reason).containsOnly("지도에 길이 없음");
    }

    @Test
    void aDestinationTheAiLeftOutIsMissingAndConfidenceIsClamped() {
        screenService.replace("nav-left-out", screens(), links());
        answer(new AiDestinationAnswer(List.of(pick("transfer", "이체하기", 1.7), pick("bills", "지로/공과금", -1))));

        NavMappingResult result = service.generate("nav-left-out");

        assertThat(result.missing()).extracting(NavMappingResult.Missing::destination).containsExactly("balance", "history");
        assertThat(result.missing()).extracting(NavMappingResult.Missing::reason).containsOnly("AI가 화면을 고르지 못함");
        assertThat(result.routes()).extracting(NavRoute::confidence).containsExactly(1.0, 0.0);
    }

    @Test
    void reusesCachedAnswer() {
        screenService.replace("nav-cache-a", screens(), links());
        screenService.replace("nav-cache-b", screens(), links());
        answer(rightAnswer());

        service.generate("nav-cache-a");
        NavMappingResult second = service.generate("nav-cache-b");

        assertThat(second.aiCalls()).isZero();
        assertThat(second.cacheHits()).isEqualTo(1);
        verify(ai, times(1)).findDestinations(anyList());
        assertThat(decisions.findAll()).singleElement()
                .satisfies(d -> assertThat(d.getScenarioId()).isEqualTo(NavMappingService.SCENARIO_ID));
    }

    @Test
    void noScreensIsAnError() {
        assertThatThrownBy(() -> service.generate("nav-nothing")).isInstanceOf(NoScreensException.class);
    }

    @Test
    void approveRetiresThePreviousOne() {
        screenService.replace("nav-approve", screens(), links());
        answer(rightAnswer());
        long first = service.generate("nav-approve").id();
        long second = service.generate("nav-approve").id();

        service.approve(first);
        service.approve(second);

        assertThat(mappings.findById(first)).get().extracting(NavMapping::getStatus).isEqualTo(MappingStatus.RETIRED);
        assertThat(service.findApproved("nav-approve")).get().extracting(NavMapping::getId).isEqualTo(second);
    }

    @Test
    void listsDraftsNewestFirst() {
        screenService.replace("nav-drafts", screens(), links());
        answer(rightAnswer());
        long first = service.generate("nav-drafts").id();
        long second = service.generate("nav-drafts").id();

        assertThat(service.list("nav-drafts", MappingStatus.DRAFT)).extracting(NavMapping::getId).containsExactly(second, first);
    }
}
