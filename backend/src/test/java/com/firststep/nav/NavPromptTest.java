package com.firststep.nav;

import java.util.List;

import com.firststep.ai.ScreenForAi;
import com.firststep.screen.ScreenSnapshot;
import com.firststep.screen.SnapshotElement;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static com.firststep.nav.NavFixtures.EMPTY;
import static com.firststep.nav.NavFixtures.popup;
import static com.firststep.nav.NavFixtures.screen;
import static org.assertj.core.api.Assertions.assertThat;

class NavPromptTest {

    private final NavPrompt prompt = new NavPrompt(JsonMapper.builder().build());

    @Test
    void masksDigitsAndLeavesOutPopupAndEmptyScreens() {
        List<ScreenForAi> visible = NavPrompt.visibleScreens(List.of(
                popup("이벤트 안내", "닫기"),
                screen("홈", "이체", "고객센터 1588-0000"),
                screen("홈", "이체", "다른 광고"),
                screen(EMPTY, "뒤로 가기"),
                screen("내 계좌", "뒤로 가기")));

        assertThat(visible).extracting(ScreenForAi::title).containsExactly("홈", "내 계좌");
        String user = prompt.user(visible);
        assertThat(user).contains("transfer", "돈을 보내는", "\"홈\"", "\"내 계좌\"", "고객센터 #")
                .doesNotContain("1588", "이벤트 안내", EMPTY, "다른 광고");
        assertThat(prompt.system()).contains("글자 그대로", "지어내지");
    }

    @Test
    void neverSendsGuideKeys() {
        ScreenSnapshot withKey = new ScreenSnapshot("홈",
                List.of(new SnapshotElement("@button:이체", "button", "이체", "secret-guide-key")), null);
        String user = prompt.user(NavPrompt.visibleScreens(List.of(withKey)));
        assertThat(user).contains("이체").doesNotContain("secret-guide-key", "guideKey");
    }

    @Test
    void sameScreensGiveTheSameCacheKeyAndAnyChangeGivesAnother() {
        List<ScreenForAi> a = NavPrompt.visibleScreens(List.of(screen("홈", "이체", "조회")));
        List<ScreenForAi> sameReordered = NavPrompt.visibleScreens(List.of(screen("홈", "조회", "이체")));
        List<ScreenForAi> other = NavPrompt.visibleScreens(List.of(screen("홈", "이체")));
        assertThat(NavPrompt.cacheKeyOf(a)).hasSize(64).isEqualTo(NavPrompt.cacheKeyOf(sameReordered))
                .isNotEqualTo(NavPrompt.cacheKeyOf(other));
    }

    @Test
    void parsesAnAnswerAndRejectsOffFormat() {
        AiDestinationAnswer answer = NavPrompt.parse("""
                ```json
                {"picks":[{"destination":"balance","screenTitle":"내 계좌","confidence":0.8,"reason":"잔액"}]}
                ```""");
        assertThat(answer.picks()).containsExactly(new AiDestinationAnswer.Pick("balance", "내 계좌", 0.8, "잔액"));
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> NavPrompt.parse("죄송해요"))
                .isInstanceOf(com.firststep.ai.AiUnavailableException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> NavPrompt.parse("{\"picks\":[{\"destination\":\"x\"}]}"))
                .isInstanceOf(com.firststep.ai.AiUnavailableException.class);
    }

    @Test
    void classifyPromptAllowsOnlyTheFourKeysOrNone() {
        assertThat(prompt.classifySystem()).contains("none", "지어내지");
        assertThat(prompt.classifyUser("잔액 #원")).contains("transfer", "bills", "잔액 #원");
        assertThat(prompt.classifySchema().toString()).contains("transfer", "balance", "history", "bills", "none");
        assertThat(NavPrompt.parseDestination("{\"destination\":\"history\"}")).isEqualTo("history");
        assertThat(NavPrompt.parseDestination("{\"destination\":\"none\"}")).isNull();
        assertThat(NavPrompt.mask("1234 그리고 12")).isEqualTo("# 그리고 12");
    }
}
