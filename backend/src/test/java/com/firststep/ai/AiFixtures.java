package com.firststep.ai;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.firststep.screen.ScreenSnapshot;
import com.firststep.screen.SnapshotElement;

/** Captured screens and fake AI answers shaped like the real demo apps. */
final class AiFixtures {

    private AiFixtures() {
    }

    static SnapshotElement el(String role, String name) {
        return new SnapshotElement("@" + role + ":" + name, role, name, null);
    }

    static SnapshotElement el(String role, String name, String guideKey) {
        return new SnapshotElement("@" + role + ":" + name, role, name, guideKey);
    }

    static ScreenSnapshot screen(String title, SnapshotElement... elements) {
        return new ScreenSnapshot(title, List.of(elements));
    }

    static AiPlacement place(String intentKey, String ref, double confidence) {
        return new AiPlacement(intentKey, ref, null, confidence, "fake");
    }

    static AiPlacement place(String intentKey, String ref, String submitRef, double confidence) {
        return new AiPlacement(intentKey, ref, submitRef, confidence, "fake");
    }

    /** 도토리뱅크: amount screen before the recipient screen; account on top, bank below. */
    static List<ScreenSnapshot> dotoriScreens() {
        return List.of(
                screen("본인확인 안내", el("button", "시작하기")),
                screen("간편비밀번호 입력", el("field", "간편비밀번호")),
                screen("안녕하세요!", el("button", "홈"), el("button", "이체"), el("button", "내역")),
                screen("얼마를 보낼까요?", el("field", "보낼 금액"), el("button", "다음")),
                screen("어디로 보낼까요?", el("field", "받는 분 계좌번호"), el("button", "새싹은행"),
                        el("button", "든든은행"), el("button", "연습은행"), el("button", "다음")),
                screen("이대로 보낼까요?", el("button", "보내기")),
                screen("이체 비밀번호 입력", el("field", "이체 비밀번호")),
                screen("손주님에게 #원을 보냈어요", el("button", "확인")));
    }

    /** A correct answer per dotori screen title (the account step listed before the bank on purpose). */
    static Map<String, List<AiPlacement>> dotoriAnswers() {
        Map<String, List<AiPlacement>> answers = new HashMap<>();
        answers.put("본인확인 안내", List.of(place("id-check-info", "@button:시작하기", 0.98)));
        answers.put("간편비밀번호 입력", List.of(place("login", "@field:간편비밀번호", 0.97)));
        answers.put("안녕하세요!", List.of(place("open-transfer", "@button:이체", 0.95)));
        answers.put("얼마를 보낼까요?", List.of(place("enter-amount", "@field:보낼 금액", "@button:다음", 0.95)));
        answers.put("어디로 보낼까요?", List.of(
                place("enter-account", "@field:받는 분 계좌번호", "@button:다음", 0.93),
                place("select-bank", "@button:새싹은행", 0.96)));
        answers.put("이대로 보낼까요?", List.of(place("confirm", "@button:보내기", 0.95)));
        answers.put("이체 비밀번호 입력", List.of(place("enter-pin", "@field:이체 비밀번호", 0.97)));
        answers.put("손주님에게 #원을 보냈어요", List.of(place("check-done", "@button:확인", 0.99)));
        return answers;
    }

    static Map<String, List<AiPlacement>> with(Map<String, List<AiPlacement>> base, String title, AiPlacement... placements) {
        Map<String, List<AiPlacement>> copy = new HashMap<>(base);
        copy.put(title, new ArrayList<>(Arrays.asList(placements)));
        return copy;
    }

    /** 연습은행 screens as captured, carrying the app's own guide keys (used only for scoring). */
    static List<ScreenSnapshot> practiceScreens() {
        return List.of(
                screen("본인 확인", el("button", "다음", "intro-next")),
                screen("비밀번호로 들어가기", el("field", "간편비밀번호", "login-pin")),
                screen("연습은행", el("button", "보내기", "home-send"), el("button", "거래내역"), el("button", "공과금")),
                screen("누구에게 보낼까요?", el("button", "새싹은행", "bank-saessak"), el("button", "든든은행", "bank-dundeun"),
                        el("button", "연습은행", "bank-yeonseup"), el("field", "받는 분 계좌번호", "account-input"),
                        el("button", "다음", "recipient-next")),
                screen("얼마를 보낼까요?", el("field", "보낼 금액", "amount-input"), el("button", "다음", "amount-next")),
                screen("손주님(새싹은행 #)에게 #원을 보낼까요?", el("button", "보내기", "confirm-send")),
                screen("이체 비밀번호", el("field", "이체 비밀번호", "transfer-pin")),
                screen("손주님에게 #원을 보냈어요", el("button", "확인", "done-ok")));
    }

    /** Seven right and two wrong (bank and the home button) against the seeded manual mapping. */
    static Map<String, List<AiPlacement>> practiceAnswersSevenRight() {
        Map<String, List<AiPlacement>> answers = new HashMap<>();
        answers.put("본인 확인", List.of(place("id-check-info", "@button:다음", 0.98)));
        answers.put("비밀번호로 들어가기", List.of(place("login", "@field:간편비밀번호", 0.97)));
        answers.put("연습은행", List.of(place("open-transfer", "@button:거래내역", 0.6)));
        answers.put("누구에게 보낼까요?", List.of(
                place("select-bank", "@button:든든은행", 0.6),
                place("enter-account", "@field:받는 분 계좌번호", "@button:다음", 0.95)));
        answers.put("얼마를 보낼까요?", List.of(place("enter-amount", "@field:보낼 금액", "@button:다음", 0.95)));
        answers.put("손주님(새싹은행 #)에게 #원을 보낼까요?", List.of(place("confirm", "@button:보내기", 0.95)));
        answers.put("이체 비밀번호", List.of(place("enter-pin", "@field:이체 비밀번호", 0.97)));
        answers.put("손주님에게 #원을 보냈어요", List.of(place("check-done", "@button:확인", 0.99)));
        return answers;
    }
}
