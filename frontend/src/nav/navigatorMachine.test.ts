import { describe, expect, it } from "vitest";
import { createNavigator, type NavEmitType } from "./navigatorMachine";
import type { NavRoute, ScreenNow } from "./types";

const ROUTE: NavRoute = {
  destination: "history",
  targetScreen: "입출금내역",
  steps: [
    { screen: "홈", elementRef: "@button:전체메뉴" },
    { screen: "전체메뉴", elementRef: "@button:입출금내역" },
  ],
};

const HOME: ScreenNow = { title: "홈", popup: false, refs: ["@button:전체메뉴", "@button:홈", "@button:조회"] };
const HOME_POPUP: ScreenNow = { title: "이벤트 안내", popup: true, refs: ["@button:닫기", "@button:오늘 하루 보지 않기", "@button:전체메뉴"] };
const MENU: ScreenNow = { title: "전체메뉴", popup: false, refs: ["@button:뒤로 가기", "@button:입출금내역", "@button:대출"] };
const EMPTY: ScreenNow = { title: "연습용 앱이라 비어 있어요", popup: false, refs: ["@button:뒤로 가기"] };
const HISTORY: ScreenNow = { title: "입출금내역", popup: false, refs: ["@button:뒤로 가기"] };

function setup(route: NavRoute = ROUTE) {
  const events: { type: NavEmitType; detail?: string }[] = [];
  const nav = createNavigator({ route, emit: (type, detail) => events.push(detail === undefined ? { type } : { type, detail }) });
  return { nav, events, types: () => events.map((e) => e.type) };
}

describe("navigatorMachine", () => {
  it("points at the route element on a route screen", () => {
    const { nav, types } = setup();
    const s = nav.update(HOME);
    expect(s.kind).toBe("onPath");
    expect(s.pointRef).toBe("@button:전체메뉴");
    expect(s.text).toContain("전체 메뉴");
    expect(types()).toEqual(["nav_started"]);
  });

  it("moves to the next route element on the next route screen", () => {
    const { nav } = setup();
    nav.update(HOME);
    const s = nav.update(MENU);
    expect(s.kind).toBe("onPath");
    expect(s.pointRef).toBe("@button:입출금내역");
    expect(s.text).toBe("'입출금내역'을 눌러요.");
  });

  it("jumps ahead when a later route screen is reached another way", () => {
    const { nav, types } = setup();
    nav.update(HOME);
    const s = nav.update(HISTORY);
    expect(s.kind).toBe("arrived");
    expect(types()).toEqual(["nav_started", "nav_arrived"]);
  });

  it("points at close while a popup is shown, then resumes", () => {
    const { nav, types } = setup();
    const p = nav.update(HOME_POPUP);
    expect(p.kind).toBe("popup");
    expect(p.pointRef).toBe("@button:닫기");
    expect(p.text).toBe("광고예요. X나 '닫기'를 누르면 사라져요.");
    nav.update(HOME_POPUP); // the same popup again is not a second close
    const s = nav.update(HOME);
    expect(s.kind).toBe("onPath");
    expect(types()).toEqual(["nav_started", "nav_popup_closed"]);
  });

  it("says how to go on when a popup has no close button it knows", () => {
    const { nav } = setup();
    const s = nav.update({ title: "알림", popup: true, refs: ["@button:확인했어요"] });
    expect(s.kind).toBe("popup");
    expect(s.pointRef).toBeNull();
    expect(s.text).toBe("창을 닫으면 계속할 수 있어요.");
  });

  it("sends the person back from a screen off the route", () => {
    const { nav, events } = setup();
    nav.update(HOME);
    const s = nav.update(EMPTY);
    expect(s.kind).toBe("offPath");
    expect(s.pointRef).toBe("@button:뒤로 가기");
    expect(s.text).toBe("여기는 다른 화면이에요. 왼쪽 위 ←를 눌러 돌아가요.");
    expect(s.offPathCount).toBe(1);
    expect(events.at(-1)).toEqual({ type: "nav_off_path", detail: "연습용 앱이라 비어 있어요" });
  });

  it("counts one wander across several off-route screens once", () => {
    const { nav } = setup();
    nav.update(HOME);
    nav.update(EMPTY);
    const s = nav.update({ title: "상품", popup: false, refs: ["@button:뒤로 가기"] });
    expect(s.offPathCount).toBe(1);
  });

  it("counts a return to the route as recovered", () => {
    const { nav, types } = setup();
    nav.update(HOME);
    nav.update(EMPTY);
    const s = nav.update(MENU);
    expect(s.kind).toBe("onPath");
    expect(types()).toEqual(["nav_started", "nav_off_path", "nav_recovered"]);
  });

  it("counts reaching the destination straight from a detour as recovered", () => {
    const { nav, types } = setup();
    nav.update(HOME);
    nav.update(EMPTY);
    nav.update(HISTORY);
    expect(types()).toEqual(["nav_started", "nav_off_path", "nav_recovered", "nav_arrived"]);
  });

  it("counts a detour interrupted by a popup once, and its return as recovered", () => {
    const { nav, types } = setup();
    nav.update(HOME);
    nav.update(EMPTY);
    nav.update(HOME_POPUP);
    nav.update(EMPTY);
    nav.update(HOME_POPUP);
    const s = nav.update(HOME);
    expect(s.offPathCount).toBe(1);
    expect(types().filter((t) => t === "nav_off_path")).toHaveLength(1);
    expect(types().filter((t) => t === "nav_recovered")).toHaveLength(1);
  });

  it("points at the home tab when an off-route screen has no back button", () => {
    const { nav } = setup();
    const s = nav.update({ title: "상품", popup: false, refs: ["@button:예금", "@button:홈", "@button:조회"] });
    expect(s.kind).toBe("offPath");
    expect(s.pointRef).toBe("@button:홈");
    expect(s.text).toBe("여기는 다른 화면이에요. 아래 '홈'을 눌러 처음 화면으로 가요.");
  });

  it("offPath with no back element falls back to a plain notice", () => {
    const { nav } = setup();
    const s = nav.update({ title: "어딘가", popup: false, refs: ["@button:확인"] });
    expect(s.kind).toBe("offPath");
    expect(s.pointRef).toBeNull();
    expect(s.text).toBe("처음 화면으로 돌아가 볼까요?");
  });

  it("arrives once and reports taps", () => {
    const { nav, events } = setup();
    nav.update(HOME);
    nav.onTap("@button:전체메뉴");
    nav.update(MENU);
    nav.onTap("@button:입출금내역");
    nav.onTap(null); // a tap on nothing is not counted
    const s = nav.update(HISTORY);
    nav.update(HISTORY);
    nav.update(HOME); // after arriving the run is over
    expect(s.kind).toBe("arrived");
    expect(s.text).toBe("찾았어요! 여기가 입출금내역이에요.");
    expect(s.pointRef).toBeNull();
    expect(nav.state().kind).toBe("arrived");
    expect(events.filter((e) => e.type === "nav_arrived")).toEqual([{ type: "nav_arrived", detail: "2" }]);
  });

  it("tells subscribers about each new state", () => {
    const { nav } = setup();
    const seen: string[] = [];
    const off = nav.subscribe((s) => seen.push(s.kind));
    nav.update(HOME);
    nav.update(EMPTY);
    off();
    nav.update(MENU);
    expect(seen).toEqual(["onPath", "offPath"]);
  });

  it("starts in a waiting state before the first screen", () => {
    const { nav } = setup();
    expect(nav.state()).toMatchObject({ kind: "waiting", pointRef: null, taps: 0, offPathCount: 0 });
  });
});
