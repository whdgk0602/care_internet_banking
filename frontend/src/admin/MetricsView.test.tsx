import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { fetchMetrics, fetchNavMetrics, type NavMetrics, type ScenarioMetrics } from "@/lib/adminApi";
import { MetricsView } from "./MetricsView";

vi.mock("@/lib/adminApi", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/adminApi")>();
  return { ...real, fetchMetrics: vi.fn(), fetchNavMetrics: vi.fn() };
});

const metrics: ScenarioMetrics = {
  runs: 12,
  guideCompleted: 7,
  soloCompletedWithoutHelp: 3,
  soloCompletedWithHelp: 2,
  steps: [
    { intentKey: "id-check-info", started: 12, completed: 12, wrongTaps: 1 },
    { intentKey: "enter-account", started: 10, completed: 6, wrongTaps: 9 },
    { intentKey: "enter-pin", started: 6, completed: 5, wrongTaps: 0 },
    { intentKey: "check-done", started: 0, completed: 0, wrongTaps: 0 },
  ],
  answers: { yes: 4, not_yet: 2, unsure: 1 },
};

async function enterToken(token = "dev-admin") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("관리 토큰"), token);
  await user.click(screen.getByRole("button", { name: "보기" }));
}

const nav: NavMetrics[] = [
  { destination: "transfer", started: 10, arrived: 9, avgOffPath: 0.5, recoveredRate: 0.8, medianSeconds: 21, medianTaps: 3, byMethod: { button: 6, keyword: 3, ai: 1 } },
  { destination: "balance", started: 0, arrived: 0, avgOffPath: 0, recoveredRate: null, medianSeconds: null, medianTaps: null, byMethod: { button: 0, keyword: 0, ai: 0 } },
  { destination: "history", started: 4, arrived: 2, avgOffPath: 1.25, recoveredRate: 0.25, medianSeconds: 47.5, medianTaps: 5.5, byMethod: { button: 4, keyword: 0, ai: 0 } },
  { destination: "bills", started: 1, arrived: 1, avgOffPath: 0, recoveredRate: null, medianSeconds: 30, medianTaps: 2, byMethod: { button: 1, keyword: 0, ai: 0 } },
];

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(fetchMetrics).mockResolvedValue(metrics);
  vi.mocked(fetchNavMetrics).mockResolvedValue(nav);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("MetricsView", () => {
  it("shows the headline numbers after a token is entered", async () => {
    render(<MetricsView />);
    await enterToken();

    expect(fetchMetrics).toHaveBeenCalledWith("send-allowance", "practice-bank", "dev-admin");
    const tile = (label: string) => screen.getByRole("group", { name: label });
    expect(within(await screen.findByRole("group", { name: "시도" })).getByText("12")).toBeInTheDocument();
    expect(within(tile("가이드 완료")).getByText("7")).toBeInTheDocument();
    expect(within(tile("혼자 완료 (도움 없이)")).getByText("3")).toBeInTheDocument();
    expect(within(tile("혼자 완료 (도움 받고)")).getByText("2")).toBeInTheDocument();
  });

  it("lists each step with its drop-off rate and marks the worst one in words", async () => {
    render(<MetricsView />);
    await enterToken();

    const row = (key: string) => screen.getByRole("row", { name: new RegExp(key) });
    expect(within(await screen.findByRole("row", { name: /id-check-info/ })).getByText("0%")).toBeInTheDocument();
    expect(within(row("enter-account")).getByText("40%")).toBeInTheDocument();
    expect(within(row("enter-account")).getByText("9")).toBeInTheDocument();
    expect(within(row("enter-pin")).getByText("17%")).toBeInTheDocument();

    expect(within(row("enter-account")).getByText("가장 많이 멈춤")).toBeInTheDocument();
    expect(screen.getAllByText("가장 많이 멈춤")).toHaveLength(1);
  });

  it("shows - for a step nobody reached", async () => {
    render(<MetricsView />);
    await enterToken();

    const row = await screen.findByRole("row", { name: /check-done/ });
    expect(within(row).getByText("-")).toBeInTheDocument();
  });

  it("shows the final question answers", async () => {
    render(<MetricsView />);
    await enterToken();

    const answers = await screen.findByRole("region", { name: "진짜 앱에서도 해보시겠어요?" });
    expect(within(answers).getByText("예").nextSibling).toHaveTextContent("4");
    expect(within(answers).getByText("아직은").nextSibling).toHaveTextContent("2");
    expect(within(answers).getByText("모르겠어요").nextSibling).toHaveTextContent("1");
  });

  it("asks to check the token on 401 and forgets it", async () => {
    vi.mocked(fetchMetrics).mockRejectedValue(new ApiError("unauthorized", 401));
    render(<MetricsView />);
    await enterToken("wrong");

    expect(await screen.findByText("토큰을 확인해주세요")).toBeInTheDocument();
    expect(sessionStorage.getItem("firststep.adminToken")).toBeNull();
  });

  it("keeps the token for this browser session and loads with it next time", async () => {
    const { unmount } = render(<MetricsView />);
    await enterToken();
    await screen.findByRole("group", { name: "시도" });
    unmount();

    render(<MetricsView />);

    expect(await screen.findByRole("group", { name: "시도" })).toBeInTheDocument();
    expect(fetchMetrics).toHaveBeenLastCalledWith("send-allowance", "practice-bank", "dev-admin");
  });

  it("MetricsView shows the navigation table", async () => {
    render(<MetricsView />);
    await enterToken();

    expect(fetchNavMetrics).toHaveBeenCalledWith("neulbom-bank", "dev-admin");
    const table = await screen.findByRole("table", { name: "메뉴 찾기" });
    const row = within(table).getByRole("row", { name: /거래내역 보기/ });
    expect(within(row).getByText("4")).toBeInTheDocument();
    expect(within(row).getByText("50%")).toBeInTheDocument();
    expect(within(row).getByText("25%")).toBeInTheDocument();
    expect(within(row).getByText("1.3")).toBeInTheDocument();
    expect(within(row).getByText("48초")).toBeInTheDocument();
    expect(within(row).getByText("5.5")).toBeInTheDocument();
    expect(within(row).getByText("버튼 4 · 말 0 · AI 0")).toBeInTheDocument();
    const empty = within(table).getByRole("row", { name: /잔액 보기/ });
    expect(within(empty).getAllByText("-").length).toBeGreaterThanOrEqual(3);
  });
});
