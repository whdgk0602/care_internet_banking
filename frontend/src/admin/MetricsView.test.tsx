import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { fetchMetrics, type ScenarioMetrics } from "@/lib/adminApi";
import { MetricsView } from "./MetricsView";

vi.mock("@/lib/adminApi", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/adminApi")>();
  return { ...real, fetchMetrics: vi.fn() };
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

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(fetchMetrics).mockResolvedValue(metrics);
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
});
