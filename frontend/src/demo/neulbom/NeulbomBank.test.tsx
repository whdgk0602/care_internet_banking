import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { locate, takeSnapshot } from "@/guide/locator";
import { createNavigator, type NavState } from "@/nav/navigatorMachine";
import type { NavRoute, ScreenNow } from "@/nav/types";
import { NEULBOM_HAND_ROUTES } from "./handRoutes";
import { EMPTY_TITLE, MENU_CATEGORIES, menuTarget } from "./menu";
import { NeulbomBank } from "./NeulbomBank";

function now(): ScreenNow {
  const snap = takeSnapshot();
  return { title: snap.title, popup: snap.popup === true, refs: snap.elements.map((e) => e.ref) };
}

const heading = () => screen.getByRole("heading", { level: 1 }).textContent;

async function closePopup(user: UserEvent) {
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "닫기" }));
}

/** Follows the navigator's pointing until it says arrived, checking every pointed element is really there. */
async function followNavigator(user: UserEvent, route: NavRoute): Promise<NavState[]> {
  const nav = createNavigator({ route, emit: () => {} });
  const seen: NavState[] = [];
  for (let i = 0; i < 10; i++) {
    const s = nav.update(now());
    seen.push(s);
    if (s.kind === "arrived") return seen;
    expect(s.pointRef, `${s.kind} on ${heading()}`).not.toBeNull();
    const el = locate(s.pointRef!);
    expect(el, `${s.pointRef} on ${heading()}`).not.toBeNull();
    nav.onTap(s.pointRef);
    await user.click(el!);
  }
  throw new Error("did not arrive in 10 screens");
}

describe("NeulbomBank", () => {
  it("opens with the event popup over home and closes it", async () => {
    const user = userEvent.setup();
    render(<NeulbomBank />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(now()).toMatchObject({ title: "이벤트 안내", popup: true });
    await closePopup(user);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(now()).toMatchObject({ title: "홈", popup: false });
  });

  it("'오늘 하루 보지 않기' also closes the popup", async () => {
    const user = userEvent.setup();
    render(<NeulbomBank />);
    await user.click(screen.getByRole("button", { name: "오늘 하루 보지 않기" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("every menu outside the four destinations leads to the shared empty screen and back", async () => {
    const user = userEvent.setup();
    render(<NeulbomBank />);
    await closePopup(user);
    await user.click(screen.getByRole("button", { name: "전체메뉴" }));
    const others = MENU_CATEGORIES.flatMap((c) => c.items).filter((name) => menuTarget(name) === "empty");
    expect(others.length).toBeGreaterThanOrEqual(15);
    for (const name of others) {
      await user.click(screen.getByRole("button", { name }));
      expect(heading()).toBe(EMPTY_TITLE);
      await user.click(screen.getByRole("button", { name: "뒤로 가기" }));
      expect(heading()).toBe("전체메뉴");
    }
  }, 20_000); // walks all 19 empty menus with real user events: slow when the whole suite runs in parallel

  it("has no guide keys and no 3+ digit runs on any screen", async () => {
    const user = userEvent.setup();
    render(<NeulbomBank />);
    const check = () => {
      const snap = takeSnapshot();
      expect(snap.elements.every((e) => e.guideKey === undefined), snap.title).toBe(true);
      expect(JSON.stringify(snap)).not.toMatch(/\d{3}/);
      expect(document.querySelectorAll("[data-guide-key]")).toHaveLength(0);
    };
    check();
    await closePopup(user);
    check();
    for (const name of ["내 계좌 보기", "뒤로 가기", "조회", "입출금내역", "뒤로 가기", "전체", "지로/공과금"]) {
      await user.click(screen.getByRole("button", { name }));
      check();
    }
  });

  it.each(NEULBOM_HAND_ROUTES.map((r) => [r.destination, r] as const))("reaches %s by its hand route", async (_, route) => {
    const user = userEvent.setup();
    render(<NeulbomBank />);
    const states = await followNavigator(user, route);
    expect(states[0].kind).toBe("popup");
    expect(heading()).toBe(route.targetScreen);
  });

  it("search reaches bills another way and the navigator arrives", async () => {
    const user = userEvent.setup();
    render(<NeulbomBank />);
    const route = NEULBOM_HAND_ROUTES.find((r) => r.destination === "bills")!;
    const nav = createNavigator({ route, emit: () => {} });
    await closePopup(user);
    expect(nav.update(now()).kind).toBe("onPath");
    await user.click(screen.getByRole("button", { name: "메뉴 검색" }));
    expect(nav.update(now()).kind).toBe("offPath");
    await user.type(screen.getByRole("textbox", { name: "메뉴 이름" }), "공과금");
    await user.click(screen.getByRole("button", { name: "지로/공과금" }));
    expect(nav.update(now()).kind).toBe("arrived");
  });

  it("goes back to the screen it came from, and tabs start a fresh trail", async () => {
    const user = userEvent.setup();
    render(<NeulbomBank />);
    await closePopup(user);
    await user.click(screen.getByRole("button", { name: "전체메뉴" }));
    await user.click(screen.getByRole("button", { name: "입출금내역" }));
    await user.click(screen.getByRole("button", { name: "뒤로 가기" }));
    expect(heading()).toBe("전체메뉴");
    await user.click(screen.getByRole("button", { name: "뒤로 가기" }));
    expect(heading()).toBe("홈");
    await user.click(screen.getByRole("button", { name: "상품" }));
    expect(heading()).toBe("상품");
    expect(screen.queryByRole("button", { name: "뒤로 가기" })).toBeNull();
  });

  it("keeps the practice banner and the virtual name on screen", () => {
    render(<NeulbomBank />);
    expect(screen.getByRole("note")).toHaveTextContent("연습용 · 진짜 돈이 아니에요");
    expect(screen.getByText("늘봄뱅크 (가상)")).toBeInTheDocument();
  });
});
