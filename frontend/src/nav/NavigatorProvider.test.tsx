import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NeulbomBank } from "@/demo/neulbom/NeulbomBank";
import { NEULBOM_HAND_ROUTES } from "@/demo/neulbom/handRoutes";
import { NAV_SETTLE_MS, NavigatorProvider } from "./NavigatorProvider";
import type { NavRoute } from "./types";

const route = (key: string) => NEULBOM_HAND_ROUTES.find((r) => r.destination === key) as NavRoute;

const settle = async () => {
  await act(async () => {});
  await act(() => vi.advanceTimersByTime(NAV_SETTLE_MS));
};

const bubble = () => screen.getByTestId("nav-bubble");

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function renderNav(key: string) {
  const emit = vi.fn();
  const onArrive = vi.fn();
  render(
    <NavigatorProvider route={route(key)} emit={emit} onArrive={onArrive}>
      <NeulbomBank />
    </NavigatorProvider>,
  );
  return { emit, onArrive };
}

describe("NavigatorProvider", () => {
  it("points at the first route element after the popup is closed", async () => {
    renderNav("transfer");
    await settle();
    expect(bubble()).toHaveAttribute("data-nav-point", "@button:닫기");
    expect(bubble()).toHaveAttribute("data-nav-kind", "popup");
    expect(bubble()).toHaveTextContent("광고예요. X나 '닫기'를 누르면 사라져요.");

    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await settle();
    expect(bubble()).toHaveAttribute("data-nav-point", "@button:이체");
    expect(bubble()).toHaveTextContent("아래쪽 줄은 자주 쓰는 메뉴예요. '이체'를 눌러요.");
  });

  it("does not block a tap off the route and points the way back", async () => {
    renderNav("transfer");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await settle();

    fireEvent.click(screen.getByRole("button", { name: "상품" }));
    await settle();
    expect(screen.getByRole("heading", { name: "상품" })).toBeInTheDocument();
    expect(bubble()).toHaveAttribute("data-nav-kind", "offPath");
    expect(bubble()).toHaveAttribute("data-nav-point", "@button:홈");
  });

  it("shows the way back on the empty screen and recovers", async () => {
    renderNav("transfer");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await settle();

    fireEvent.click(screen.getByRole("button", { name: "환전" }));
    await settle();
    expect(bubble()).toHaveAttribute("data-nav-point", "@button:뒤로 가기");
    expect(bubble()).toHaveTextContent("왼쪽 위 ←를 눌러 돌아가요.");

    fireEvent.click(screen.getByRole("button", { name: "뒤로 가기" }));
    await settle();
    expect(bubble()).toHaveAttribute("data-nav-kind", "onPath");
    expect(bubble()).toHaveAttribute("data-nav-point", "@button:이체");
  });

  it("sends nav events in order and reports arrival with the tap count", async () => {
    const { emit, onArrive } = renderNav("transfer");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "환전" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "뒤로 가기" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "이체" }));
    await settle();

    expect(emit.mock.calls).toEqual([
      ["nav_started", undefined],
      ["nav_popup_closed", undefined],
      ["nav_off_path", "연습용 앱이라 비어 있어요"],
      ["nav_recovered", undefined],
      ["nav_arrived", "4"],
    ]);
    expect(onArrive).toHaveBeenCalledTimes(1);
    expect(onArrive).toHaveBeenCalledWith(4);
    expect(screen.queryByTestId("nav-bubble")).not.toBeInTheDocument();
  });

  it("follows a two-step route", async () => {
    const { onArrive } = renderNav("history");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "조회" }));
    await settle();
    expect(bubble()).toHaveAttribute("data-nav-point", "@button:입출금내역");
    fireEvent.click(screen.getByRole("button", { name: "입출금내역" }));
    await settle();
    expect(onArrive).toHaveBeenCalledWith(3);
  });

  it("scrolls the pointed element into view, so a target below the screen is found", async () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
      scrolled.push(this.getAttribute("aria-label") ?? this.textContent ?? "");
    });
    renderNav("bills");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "전체메뉴" }));
    await settle();
    expect(scrolled.at(-1)).toContain("지로/공과금");
    expect(Element.prototype.scrollIntoView).toHaveBeenLastCalledWith({ block: "nearest", behavior: "smooth" });
  });
});
