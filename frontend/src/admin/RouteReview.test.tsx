import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import {
  approveNavMapping,
  fetchCapture,
  fetchNavDrafts,
  generateNavMapping,
  type NavMappingResult,
  type NavMappingSummary,
} from "@/lib/adminApi";
import type { NavRoute } from "@/nav/types";
import { RouteReview } from "./RouteReview";

vi.mock("@/lib/adminApi", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/adminApi")>();
  return { ...real, fetchCapture: vi.fn(), fetchNavDrafts: vi.fn(), generateNavMapping: vi.fn(), approveNavMapping: vi.fn() };
});

const routes: NavRoute[] = [
  { destination: "transfer", targetScreen: "이체하기", steps: [{ screen: "홈", elementRef: "@button:이체" }], confidence: 0.95, reason: "이체 화면" },
  { destination: "balance", targetScreen: "내 계좌", steps: [{ screen: "홈", elementRef: "@button:내 계좌 보기" }], confidence: 0.6, reason: "잔액이 보여요" },
  {
    destination: "history",
    targetScreen: "입출금내역",
    steps: [
      { screen: "홈", elementRef: "@button:전체메뉴" },
      { screen: "전체메뉴", elementRef: "@button:입출금내역" },
    ],
    confidence: 0.9,
    reason: "내역",
  },
  { destination: "bills", targetScreen: "지로/공과금", steps: [{ screen: "홈", elementRef: "@button:전체메뉴" }, { screen: "전체메뉴", elementRef: "@button:지로/공과금" }], confidence: 0.88, reason: "공과금" },
];

const draft = (id: number): NavMappingSummary => ({ id, appId: "neulbom-bank", status: "DRAFT", source: "AI", routes, createdAt: "2026-12-27T10:00:00Z" });

beforeEach(() => {
  vi.mocked(fetchCapture).mockResolvedValue({
    screens: [{ seq: 0, title: "홈", screenHash: "h", elementCount: 5, capturedAt: "2026-12-27T09:00:00Z" }],
    transitions: [{ from: 0, elementRef: "@button:이체", to: 1 }, { from: 0, elementRef: "@button:조회", to: 2 }],
  });
  vi.mocked(fetchNavDrafts).mockResolvedValue([]);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("RouteReview", () => {
  it("shows the capture counts for 늘봄뱅크", async () => {
    render(<RouteReview token="dev-admin" />);
    expect(await screen.findByText("수집한 화면 1개 · 연결 2개")).toBeInTheDocument();
    expect(fetchCapture).toHaveBeenCalledWith("neulbom-bank", "dev-admin");
  });

  it("shows drafts after reload", async () => {
    vi.mocked(fetchNavDrafts).mockResolvedValue([draft(5)]);
    render(<RouteReview token="dev-admin" />);
    const section = await screen.findByRole("region", { name: "초안 #5" });
    expect(within(section).getByText("홈 › 전체메뉴 › 입출금내역")).toBeInTheDocument();
    expect(within(section).getByRole("button", { name: "승인하기" })).toBeInTheDocument();
  });

  it("highlights low confidence", async () => {
    vi.mocked(generateNavMapping).mockResolvedValue({ id: 9, routes, missing: [], aiCalls: 1, cacheHits: 0 });
    render(<RouteReview token="dev-admin" />);
    await userEvent.click(await screen.findByRole("button", { name: "AI 경로 만들기" }));

    const result = await screen.findByRole("region", { name: "AI 경로 결과" });
    const low = within(result).getByRole("row", { name: /잔액 보기/ });
    expect(within(low).getByText("확신 낮음")).toBeInTheDocument();
    expect(within(low).getByText("60%")).toBeInTheDocument();
    expect(within(low).getByText("잔액이 보여요")).toBeInTheDocument();
    expect(within(within(result).getByRole("row", { name: /돈 보내기/ })).queryByText("확신 낮음")).not.toBeInTheDocument();
    expect(within(result).getByText("AI 호출 1 · 캐시 0")).toBeInTheDocument();
    expect(fetchNavDrafts).toHaveBeenCalledTimes(2);
  });

  it("lists missing destinations and hides approve", async () => {
    const incomplete: NavMappingResult = {
      id: null,
      routes: routes.slice(0, 1),
      missing: [{ destination: "balance", reason: "수집한 화면에 없는 제목" }],
      aiCalls: 0,
      cacheHits: 1,
    };
    vi.mocked(generateNavMapping).mockResolvedValue(incomplete);
    render(<RouteReview token="dev-admin" />);
    await userEvent.click(await screen.findByRole("button", { name: "AI 경로 만들기" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("빠진 목적지가 있어서 초안을 만들지 않았어요.");
    expect(alert).toHaveTextContent("잔액 보기: 수집한 화면에 없는 제목");
    expect(screen.queryByRole("button", { name: "승인하기" })).not.toBeInTheDocument();
  });

  it("approves a draft", async () => {
    vi.mocked(fetchNavDrafts).mockResolvedValueOnce([draft(5)]).mockResolvedValue([]);
    vi.mocked(approveNavMapping).mockResolvedValue();
    render(<RouteReview token="dev-admin" />);
    const section = await screen.findByRole("region", { name: "초안 #5" });

    await userEvent.click(within(section).getByRole("button", { name: "승인하기" }));

    expect(approveNavMapping).toHaveBeenCalledWith(5, "dev-admin");
    expect(await screen.findByText("#5 초안을 승인했어요. 이제 /find에서 이 경로로 안내해요.")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "초안 #5" })).not.toBeInTheDocument();
  });

  it("shows 503 as AI unavailable", async () => {
    vi.mocked(generateNavMapping).mockRejectedValue(new ApiError("x", 503));
    render(<RouteReview token="dev-admin" />);
    await userEvent.click(await screen.findByRole("button", { name: "AI 경로 만들기" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("지금은 AI를 쓸 수 없어요");
  });

  it("offers capture when nothing was captured", async () => {
    vi.mocked(fetchCapture).mockResolvedValue({ screens: [], transitions: [] });
    render(<RouteReview token="dev-admin" />);
    expect(await screen.findByRole("link", { name: "화면 수집하러 가기" })).toHaveAttribute("href", "/demo/neulbom-bank?capture=1");
    expect(screen.queryByRole("button", { name: "AI 경로 만들기" })).not.toBeInTheDocument();
  });
});
