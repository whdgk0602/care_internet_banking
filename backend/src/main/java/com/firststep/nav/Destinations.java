package com.firststep.nav;

import java.util.List;
import java.util.Optional;

/** The four destinations, in button order. Same keys and order as the frontend's DESTINATIONS. */
public final class Destinations {

    public static final List<Destination> ALL = List.of(
            new Destination("transfer", "돈 보내기", "다른 사람 계좌로 돈을 보내는 화면"),
            new Destination("balance", "잔액 보기", "내 계좌에 돈이 얼마 있는지 보는 화면"),
            new Destination("history", "거래내역 보기", "돈이 들어오고 나간 기록을 보는 화면"),
            new Destination("bills", "공과금 내기", "전기·수도·관리비 같은 공과금을 내는 화면"));

    private Destinations() {
    }

    public static Optional<Destination> find(String key) {
        return ALL.stream().filter(d -> d.key().equals(key)).findFirst();
    }
}
