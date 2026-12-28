package com.firststep.nav;

import java.util.Arrays;
import java.util.List;

import com.firststep.screen.ScreenSnapshot;
import com.firststep.screen.ScreenTransition;
import com.firststep.screen.SnapshotElement;

/** A small Neulbom-like app: an opening popup, a home with tabs, four destinations and an empty menu. */
final class NavFixtures {

    static final String EMPTY = "연습용 앱이라 비어 있어요";

    private NavFixtures() {
    }

    static SnapshotElement button(String name) {
        return new SnapshotElement("@button:" + name, "button", name, null);
    }

    static ScreenSnapshot screen(String title, String... buttons) {
        return new ScreenSnapshot(title, Arrays.stream(buttons).map(NavFixtures::button).toList(), null);
    }

    static ScreenSnapshot popup(String title, String... buttons) {
        return new ScreenSnapshot(title, Arrays.stream(buttons).map(NavFixtures::button).toList(), true);
    }

    static List<ScreenSnapshot> screens() {
        return List.of(
                popup("이벤트 안내", "닫기"),
                screen("홈", "이체", "조회", "전체메뉴", "내 계좌 보기"),
                screen("이체하기", "뒤로 가기", "다음"),
                screen("조회", "뒤로 가기", "입출금내역"),
                screen("입출금내역", "뒤로 가기"),
                screen("전체메뉴", "뒤로 가기", "지로/공과금", "대출 상담"),
                screen("지로/공과금", "뒤로 가기", "전기요금 납부하기"),
                screen("내 계좌", "뒤로 가기", "잔액 새로고침"),
                screen(EMPTY, "뒤로 가기"));
    }

    static List<ScreenTransition> links() {
        return List.of(
                new ScreenTransition(0, "@button:닫기", 1),
                new ScreenTransition(1, "@button:이체", 2),
                new ScreenTransition(1, "@button:조회", 3),
                new ScreenTransition(3, "@button:입출금내역", 4),
                new ScreenTransition(1, "@button:전체메뉴", 5),
                new ScreenTransition(5, "@button:지로/공과금", 6),
                new ScreenTransition(1, "@button:내 계좌 보기", 7),
                new ScreenTransition(5, "@button:대출 상담", 8));
    }

    static AiDestinationAnswer.Pick pick(String destination, String title, double confidence) {
        return new AiDestinationAnswer.Pick(destination, title, confidence, "fake");
    }

    static AiDestinationAnswer rightAnswer() {
        return new AiDestinationAnswer(List.of(
                pick("transfer", "이체하기", 0.95),
                pick("balance", "내 계좌", 0.9),
                pick("history", "입출금내역", 0.92),
                pick("bills", "지로/공과금", 0.88)));
    }
}
