import { render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import scenarioJson from "../../../backend/src/main/resources/scenarios/send-allowance.json";
import mappingJson from "../../../backend/src/main/resources/mappings/practice-bank/send-allowance.json";
import type { AppMapping, GuideEvent, Scenario } from "@/guide/types";
import { ApiError, fetchMapping, fetchScenario, postEvents, postEventsOnExit } from "@/lib/api";
import { PracticeFlow } from "./PracticeFlow";

vi.mock("@/lib/api", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...real,
    fetchScenario: vi.fn(),
    fetchMapping: vi.fn(),
    postEvents: vi.fn(),
    postEventsOnExit: vi.fn(),
  };
});

const scenario = scenarioJson as Scenario;
const mapping = { id: 1, source: "MANUAL", ...mappingJson } as AppMapping;

const sent = (): GuideEvent[] => vi.mocked(postEvents).mock.calls.flatMap(([events]) => events);

beforeEach(() => {
  vi.mocked(fetchScenario).mockResolvedValue(scenario);
  vi.mocked(fetchMapping).mockResolvedValue(mapping);
  vi.mocked(postEvents).mockResolvedValue(undefined);
});

afterEach(() => {
  vi.clearAllMocks();
});

async function press(user: UserEvent, digits: string) {
  for (const d of digits) await user.click(screen.getByRole("button", { name: d }));
}

/** Plays one whole run of "용돈 보내기" with correct answers. Works in guide and solo mode. */
async function playRun(user: UserEvent) {
  await user.click(await screen.findByRole("button", { name: "다음" }));
  await press(user, "1234");
  await user.click(await screen.findByRole("button", { name: "보내기" }));
  await user.click(screen.getByRole("button", { name: "새싹은행" }));
  await press(user, "32101234567");
  await user.click(screen.getByRole("button", { name: "다음" }));
  await press(user, "50000");
  await user.click(screen.getByRole("button", { name: "다음" }));
  await user.click(screen.getByRole("button", { name: "보내기" }));
  await press(user, "5678");
  await user.click(await screen.findByRole("button", { name: "확인" }));
}

// Each test plays the whole nine-step flow with real timers, so they need more than the default 5s.
describe("PracticeFlow", { timeout: 20000 }, () => {
  it("shows a retry screen when loading fails, and loads again on 다시 시도", async () => {
    const user = userEvent.setup();
    vi.mocked(fetchScenario).mockRejectedValueOnce(new ApiError("down", null));
    render(<PracticeFlow name="민수" guideOff={false} />);

    expect(await screen.findByText("잠시 후 다시 열어주세요")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(await screen.findByRole("button", { name: "다음" })).toBeInTheDocument();
    expect(fetchScenario).toHaveBeenCalledTimes(2);
  });

  it("falls back to 손주 for a name that breaks the rule", async () => {
    const user = userEvent.setup();
    render(<PracticeFlow name="<script>" guideOff={false} />);
    await user.click(await screen.findByRole("button", { name: "다음" }));
    await press(user, "1234");
    await user.click(await screen.findByRole("button", { name: "보내기" }));

    expect(screen.getByText("받는 분: 손주")).toBeInTheDocument();
    expect(screen.queryByText(/script/)).not.toBeInTheDocument();
  });

  it("offers a solo run after a guided run, with a new run id", async () => {
    const user = userEvent.setup();
    render(<PracticeFlow name="민수" guideOff={false} />);
    expect(await screen.findByRole("button", { name: "다시 보기" })).toBeInTheDocument(); // guide bubble

    await playRun(user);
    expect(await screen.findByText("이번엔 혼자 해볼까요?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "혼자 해보기" }));

    expect(await screen.findByRole("button", { name: "도와주세요" })).toBeInTheDocument();
    await waitFor(() => expect(new Set(sent().map((e) => e.runId)).size).toBe(2), { timeout: 3000 });
    const soloStart = sent().find((e) => e.type === "run_started" && e.mode === "solo");
    expect(soloStart).toBeDefined();
  });

  it("starts without the guide bubble when guide=off", async () => {
    render(<PracticeFlow name="민수" guideOff={true} />);

    expect(await screen.findByRole("button", { name: "도와주세요" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 보기" })).not.toBeInTheDocument();
  });

  it("asks the final question after a solo run and records the answer", async () => {
    const user = userEvent.setup();
    render(<PracticeFlow name="민수" guideOff={true} />);

    await playRun(user);
    expect(await screen.findByText("진짜 은행 앱에서도 해보시겠어요?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "예" }));

    expect(await screen.findByText("고맙습니다")).toBeInTheDocument();
    await waitFor(() => expect(sent().some((e) => e.type === "intent_answer" && e.answer === "yes")).toBe(true));
    expect(sent().some((e) => e.type === "scenario_completed" && e.mode === "solo")).toBe(true);
  });

  it("goes to the end even if every event upload fails", async () => {
    const user = userEvent.setup();
    vi.mocked(postEvents).mockRejectedValue(new Error("backend down"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<PracticeFlow name="민수" guideOff={true} />);

    await playRun(user);
    await user.click(await screen.findByRole("button", { name: "아직은" }));

    expect(await screen.findByText("고맙습니다")).toBeInTheDocument();
  });

  it("records one abandoned event when the flow unmounts mid-run, even after pagehide", async () => {
    const { unmount } = render(<PracticeFlow name="민수" guideOff={false} />);
    await screen.findByRole("button", { name: "다음" });

    window.dispatchEvent(new Event("pagehide"));
    unmount();

    const exitEvents = vi.mocked(postEventsOnExit).mock.calls.flatMap(([events]) => events);
    expect(exitEvents.filter((e) => e.type === "abandoned")).toEqual([
      expect.objectContaining({ type: "abandoned", intentKey: "id-check-info", mode: "guide" }),
    ]);
  });

  it("never puts the invite name into any event", async () => {
    const user = userEvent.setup();
    render(<PracticeFlow name="민수" guideOff={false} />);

    await playRun(user);
    await user.click(await screen.findByRole("button", { name: "혼자 해보기" }));
    window.dispatchEvent(new Event("pagehide"));

    const exitEvents = vi.mocked(postEventsOnExit).mock.calls.flatMap(([events]) => events);
    expect(exitEvents.some((e) => e.type === "abandoned")).toBe(true);
    const everything = JSON.stringify([...sent(), ...exitEvents]);
    expect(everything.length).toBeGreaterThan(100);
    expect(everything).not.toContain("민수");
  });
});
