package com.firststep.nav;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import com.firststep.screen.ScreenTransition;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RouteFinderTest {

    private static RouteFinder.Screen screen(String title) {
        return new RouteFinder.Screen(title, false);
    }

    private static RouteFinder.Screen popup(String title) {
        return new RouteFinder.Screen(title, true);
    }

    private static ScreenTransition link(int from, String ref, int to) {
        return new ScreenTransition(from, ref, to);
    }

    // 0 popup, 1 홈, 2 전체메뉴, 3 조회, 4 입출금내역, 5 빈 화면, 6 홈 (another ad shown: same title, same place)
    private static final List<RouteFinder.Screen> SCREENS = List.of(
            popup("이벤트 안내"), screen("홈"), screen("전체메뉴"), screen("조회"), screen("입출금내역"),
            screen("연습용 앱이라 비어 있어요"), screen("홈"));

    private static final List<ScreenTransition> LINKS = List.of(
            link(0, "@button:닫기", 1),
            link(1, "@button:전체메뉴", 2),
            link(2, "@button:대출 신청", 5),
            link(5, "@button:뒤로 가기", 2),
            link(2, "@button:조회", 3),
            link(3, "@button:입출금내역", 4),
            link(2, "@button:입출금내역", 4),
            link(4, "@button:뒤로 가기", 2),
            link(2, "@button:뒤로 가기", 6),
            link(6, "@button:조회", 3));

    @Test
    void findsTheShortestRoute() {
        assertThat(RouteFinder.find(SCREENS, LINKS, "입출금내역")).contains(List.of(
                new NavStep("홈", "@button:전체메뉴"),
                new NavStep("전체메뉴", "@button:입출금내역")));
    }

    @Test
    void treatsScreensWithTheSameTitleAsOnePlace() {
        // 홈 (seq 6) → 조회 is a link from the same place as 홈 (seq 1): a 2-step route exists.
        assertThat(RouteFinder.find(SCREENS, LINKS, "조회")).contains(List.of(new NavStep("홈", "@button:조회")));
    }

    @Test
    void prefersEarlierCapturedLinkOnTies() {
        List<ScreenTransition> links = List.of(link(1, "@button:송금", 2), link(1, "@button:이체", 2));
        List<RouteFinder.Screen> screens = List.of(screen("홈"), screen("홈"), screen("이체하기"));
        assertThat(RouteFinder.find(screens, links, "이체하기")).contains(List.of(new NavStep("홈", "@button:송금")));
    }

    @Test
    void startsAfterTheOpeningPopupAndNeverRoutesThroughAPopup() {
        List<RouteFinder.Screen> screens = List.of(popup("이벤트 안내"), screen("홈"), popup("알림"), screen("내 계좌"));
        List<ScreenTransition> links = List.of(link(0, "@button:닫기", 1), link(1, "@button:알림", 2), link(2, "@button:내 계좌", 3));
        assertThat(RouteFinder.find(screens, links, "내 계좌")).isEmpty();
        assertThat(RouteFinder.find(screens, links, "홈")).contains(List.of());
    }

    @Test
    void endsOnCycles() {
        List<RouteFinder.Screen> screens = List.of(screen("홈"), screen("A"), screen("B"), screen("목적지"));
        List<ScreenTransition> links = List.of(link(0, "@button:a", 1), link(1, "@button:b", 2), link(2, "@button:a", 1),
                link(1, "@button:홈", 0));
        assertThat(RouteFinder.find(screens, links, "목적지")).isEmpty();
    }

    @Test
    void returnsEmptyForAnUnknownTitleOrNoScreens() {
        assertThat(RouteFinder.find(SCREENS, LINKS, "없는 화면")).isEmpty();
        assertThat(RouteFinder.find(List.of(), List.of(), "홈")).isEmpty();
        assertThat(RouteFinder.find(List.of(popup("이벤트 안내")), List.of(), "이벤트 안내")).isEqualTo(Optional.empty());
    }

    private static RouteFinder.Screen screen(String title, String... refs) {
        return new RouteFinder.Screen(title, false, Set.of(refs));
    }

    @Test
    void neverRoutesThroughABackLink() {
        // ← on 전체메뉴 went to 이체하기 only because 이체하기 came before; from 홈 it would go back to 홈.
        List<RouteFinder.Screen> screens = List.of(screen("홈"), screen("이체하기"), screen("전체메뉴"));
        List<ScreenTransition> links = List.of(link(0, "@button:전체메뉴", 2), link(2, "@button:뒤로 가기", 1));
        assertThat(RouteFinder.find(screens, links, "이체하기")).isEmpty();
    }

    @Test
    void usesOnlyButtonsOnEveryCaptureOfAScreen() {
        // '지로/공과금' shows on 메뉴 검색 only after typing: arriving there, it is not on screen.
        List<RouteFinder.Screen> screens = List.of(
                screen("홈", "@button:메뉴 검색", "@button:전체메뉴"),
                screen("메뉴 검색", "@textbox:검색어"),
                screen("메뉴 검색", "@textbox:검색어", "@button:지로/공과금"),
                screen("지로/공과금", "@button:납부하기"),
                screen("전체메뉴", "@button:지로/공과금"));
        List<ScreenTransition> links = List.of(
                link(0, "@button:메뉴 검색", 1),
                link(2, "@button:지로/공과금", 3),
                link(0, "@button:전체메뉴", 4),
                link(4, "@button:지로/공과금", 3));
        assertThat(RouteFinder.find(screens, links, "지로/공과금")).contains(List.of(
                new NavStep("홈", "@button:전체메뉴"),
                new NavStep("전체메뉴", "@button:지로/공과금")));
    }
}
