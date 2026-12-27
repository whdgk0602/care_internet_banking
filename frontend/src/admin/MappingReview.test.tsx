import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Scenario } from "@/guide/types";
import { ApiError, fetchScenario } from "@/lib/api";
import {
  approveMapping,
  fetchScreens,
  generateAiMapping,
  type AiMappingResult,
  type AiStep,
} from "@/lib/adminApi";
import { MappingReview } from "./MappingReview";

vi.mock("@/lib/adminApi", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/adminApi")>();
  return {
    ...real,
    fetchScreens: vi.fn(),
    generateAiMapping: vi.fn(),
    approveMapping: vi.fn(),
    fetchCapture: vi.fn(async () => ({ screens: [], transitions: [] })),
    fetchNavDrafts: vi.fn(async () => []),
  };
});
vi.mock("@/lib/api", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/api")>();
  return { ...real, fetchScenario: vi.fn() };
});

const KEYS = [
  "id-check-info",
  "login",
  "open-transfer",
  "enter-amount",
  "select-bank",
  "enter-account",
  "confirm",
  "enter-pin",
  "check-done",
];

const scenario = {
  id: "send-allowance",
  title: "손주에게 용돈 보내기",
  stages: KEYS.map((key) => [
    { key, guideText: `${key} 안내`, moneyCritical: false, completion: { type: "tap" } },
  ]),
} as unknown as Scenario;

const step = (intentKey: string, extra: Partial<AiStep> = {}): AiStep => ({
  intentKey,
  screen: `${intentKey} 화면`,
  elementKey: `@button:${intentKey}`,
  submitElementKey: null,
  confidence: 0.95,
  reason: `${intentKey} 이유`,
  moneyCritical: false,
  handoff: false,
  ...extra,
});

const created: AiMappingResult = {
  mappingId: 42,
  steps: KEYS.map((k) =>
    k === "confirm" ? step(k, { confidence: 0.7, moneyCritical: true, handoff: true }) : step(k),
  ),
  errors: [],
  accuracy: { correct: 7, total: 9 },
  aiCalls: 8,
  cacheHits: 0,
};

const screens = [{ seq: 0, title: "본인확인 안내", screenHash: "h", elementCount: 1, capturedAt: "2026-12-20T01:02:03Z" }];

async function signInAndPick(appName = "도토리뱅크 (가상)") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("관리 토큰"), "dev-admin");
  await user.click(screen.getByRole("button", { name: "보기" }));
  await user.click(await screen.findByRole("button", { name: appName }));
  return user;
}

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(fetchScenario).mockResolvedValue(scenario);
  vi.mocked(fetchScreens).mockResolvedValue(screens);
  vi.mocked(generateAiMapping).mockResolvedValue(created);
  vi.mocked(approveMapping).mockResolvedValue();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("MappingReview", () => {
  it("shows a draft as a table with word badges and approves it once", async () => {
    render(<MappingReview />);
    const user = await signInAndPick();

    expect(await screen.findByText(/수집한 화면 1개/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "AI 연결표 만들기" }));

    expect(generateAiMapping).toHaveBeenCalledWith("dotori-bank", "send-allowance", "dev-admin");
    const table = await screen.findByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(10); // header + 9
    const confirm = within(table).getByRole("row", { name: /confirm 안내/ });
    expect(within(confirm).getByText("70%")).toBeInTheDocument();
    expect(within(confirm).getByText("돈이 오가는 단계")).toBeInTheDocument();
    expect(within(confirm).getByText("확신 낮음 → 상담 안내")).toBeInTheDocument();
    expect(within(confirm).getByText("confirm 이유")).toBeInTheDocument();
    expect(screen.getAllByText("확신 낮음 → 상담 안내")).toHaveLength(1);
    expect(screen.getByText("AI 호출 8 · 캐시 0")).toBeInTheDocument();
    expect(screen.getByText("9개 중 7개 일치")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "승인하기" }));

    expect(approveMapping).toHaveBeenCalledTimes(1);
    expect(approveMapping).toHaveBeenCalledWith(42, "dev-admin");
    expect(await screen.findByText("승인했어요. 이제 /demo에서 이 연결표로 안내해요.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "승인하기" })).not.toBeInTheDocument();
  });

  it("ignores a slow result for an app the admin has left, so approval cannot hit the wrong draft", async () => {
    let finish: (r: AiMappingResult) => void = () => {};
    vi.mocked(generateAiMapping).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<MappingReview />);
    const user = await signInAndPick("도토리뱅크 (가상)");
    await user.click(await screen.findByRole("button", { name: "AI 연결표 만들기" }));

    await user.click(screen.getByRole("button", { name: "바다은행 (가상)" }));
    await act(async () => finish(created));

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "승인하기" })).not.toBeInTheDocument();
  });

  it("names the app the draft belongs to", async () => {
    render(<MappingReview />);
    const user = await signInAndPick();
    await user.click(await screen.findByRole("button", { name: "AI 연결표 만들기" }));

    expect(await screen.findByRole("region", { name: "도토리뱅크 (가상) AI 연결표" })).toBeInTheDocument();
  });

  it("lists the errors and offers no approval when the AI mapping is incomplete", async () => {
    vi.mocked(generateAiMapping).mockResolvedValue({
      ...created,
      mappingId: null,
      steps: created.steps.filter((s) => s.intentKey !== "enter-pin"),
      errors: ["Missing intent: enter-pin"],
      accuracy: null,
    });
    render(<MappingReview />);
    const user = await signInAndPick();
    await user.click(await screen.findByRole("button", { name: "AI 연결표 만들기" }));

    expect(await screen.findByText("Missing intent: enter-pin")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "승인하기" })).not.toBeInTheDocument();
  });

  it("says the AI is unavailable on 503", async () => {
    vi.mocked(generateAiMapping).mockRejectedValue(new ApiError("unavailable", 503));
    render(<MappingReview />);
    const user = await signInAndPick();
    await user.click(await screen.findByRole("button", { name: "AI 연결표 만들기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("지금은 AI를 쓸 수 없어요");
  });

  it("links to capture mode when the app has no captured screens", async () => {
    vi.mocked(fetchScreens).mockResolvedValue([]);
    render(<MappingReview />);
    await signInAndPick("바다은행 (가상)");

    const link = await screen.findByRole("link", { name: /화면 수집하러 가기/ });
    expect(link).toHaveAttribute("href", "/demo/bada-bank?capture=1");
    expect(screen.queryByRole("button", { name: "AI 연결표 만들기" })).not.toBeInTheDocument();
  });

  it("asks to check the token when it is rejected", async () => {
    vi.mocked(fetchScreens).mockRejectedValue(new ApiError("unauthorized", 401));
    render(<MappingReview />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("관리 토큰"), "wrong");
    await user.click(screen.getByRole("button", { name: "보기" }));

    expect(await screen.findByText("토큰을 확인해주세요")).toBeInTheDocument();
    expect(sessionStorage.getItem("firststep.adminToken")).toBeNull();
  });

  it("switches to the route mapping tab", async () => {
    render(<MappingReview />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("관리 토큰"), "dev-admin");
    await user.click(screen.getByRole("button", { name: "보기" }));
    await user.click(await screen.findByRole("tab", { name: "경로 연결표" }));
    expect(screen.getByRole("tab", { name: "경로 연결표" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByRole("tabpanel", { name: "경로 연결표" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "화면 수집하러 가기" })).toHaveAttribute("href", "/demo/neulbom-bank?capture=1");
  });
});
