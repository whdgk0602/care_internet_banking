import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import scenarioJson from "../../../backend/src/main/resources/scenarios/send-allowance.json";
import type { AppMapping, Scenario } from "@/guide/types";
import { ApiError, fetchMapping, fetchScenario } from "@/lib/api";
import { DemoHost } from "./DemoHost";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchScenario: vi.fn(),
  fetchMapping: vi.fn(),
  postEvents: vi.fn(),
  postEventsOnExit: vi.fn(),
}));

const NOT_READY = "아직 안내가 준비되지 않았어요";

const dotoriMapping: AppMapping = {
  id: 7,
  appId: "dotori-bank",
  scenarioId: "send-allowance",
  source: "AI",
  steps: [
    { intentKey: "id-check-info", screen: "intro", elementKey: "@button:시작하기", confidence: 0.98 },
    { intentKey: "login", screen: "login", elementKey: "@field:간편비밀번호", confidence: 0.97 },
    { intentKey: "open-transfer", screen: "home", elementKey: "@button:이체", confidence: 0.95 },
    { intentKey: "enter-amount", screen: "amount", elementKey: "@field:보낼 금액", submitElementKey: "@button:다음", confidence: 0.95 },
    { intentKey: "select-bank", screen: "recipient", elementKey: "@button:새싹은행", confidence: 0.95 },
    { intentKey: "enter-account", screen: "recipient", elementKey: "@field:받는 분 계좌번호", submitElementKey: "@button:다음", confidence: 0.95 },
    { intentKey: "confirm", screen: "confirm", elementKey: "@button:보내기", confidence: 0.95 },
    { intentKey: "enter-pin", screen: "pin", elementKey: "@field:이체 비밀번호", confidence: 0.95 },
    { intentKey: "check-done", screen: "done", elementKey: "@button:확인", confidence: 0.95 },
  ],
};

beforeEach(() => {
  vi.mocked(fetchScenario).mockReset().mockResolvedValue(scenarioJson as Scenario);
  vi.mocked(fetchMapping).mockReset();
});

describe("DemoHost", () => {
  it("shows the app without a guide, under a notice, when the app has no approved mapping (404)", async () => {
    vi.mocked(fetchMapping).mockRejectedValue(new ApiError("not found", 404));
    render(<DemoHost appId="dotori-bank" capture={false} />);

    expect(await screen.findByText(NOT_READY)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "시작하기" })).toBeInTheDocument();
    expect(document.querySelector("[data-guide-ui]")).toBeNull();
    expect(fetchMapping).toHaveBeenCalledWith("dotori-bank", "send-allowance");
  });

  it("shows the same notice when loading fails for any other reason", async () => {
    vi.mocked(fetchMapping).mockRejectedValue(new ApiError("network", null));
    render(<DemoHost appId="dotori-bank" capture={false} />);

    expect(await screen.findByText(NOT_READY)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "시작하기" })).toBeInTheDocument();
  });

  it("guides the app when a mapping is approved", async () => {
    vi.mocked(fetchMapping).mockResolvedValue(dotoriMapping);
    render(<DemoHost appId="dotori-bank" capture={false} />);

    expect(await screen.findByRole("button", { name: "시작하기" })).toBeInTheDocument();
    expect(await screen.findByText(/신분증을 확인해요/)).toBeInTheDocument();
    expect(screen.queryByText(NOT_READY)).not.toBeInTheDocument();
  });

  it("shows the app with the capture panel in capture mode, without loading a guide", () => {
    render(<DemoHost appId="dotori-bank" capture />);

    expect(screen.getByRole("button", { name: "시작하기" })).toBeInTheDocument();
    expect(fetchMapping).not.toHaveBeenCalled();
    expect(screen.queryByTestId("guide-overlay")).toBeNull();
    expect(screen.getByText("관리자 화면에서 토큰을 먼저 넣어 주세요")).toBeInTheDocument();
  });

  it("hosts the practice bank too", () => {
    render(<DemoHost appId="practice-bank" capture />);

    expect(screen.getByRole("heading", { name: "본인 확인" })).toBeInTheDocument();
  });
});
