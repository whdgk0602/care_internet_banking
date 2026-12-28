import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEventQueue } from "./eventQueue";
import type { GuideEvent, GuideMode } from "./types";

const base = {
  sessionId: "11111111-1111-4111-8111-111111111111",
  runId: "22222222-2222-4222-8222-222222222222",
  scenarioId: "send-allowance",
  appId: "practice-bank",
};

function setup(mode: GuideMode = "guide") {
  let currentMode = mode;
  const send = vi.fn<(events: GuideEvent[]) => Promise<void>>().mockResolvedValue(undefined);
  const sendOnExit = vi.fn<(events: GuideEvent[]) => void>();
  const queue = createEventQueue({ ...base, getMode: () => currentMode }, send, sendOnExit);
  return { queue, send, sendOnExit, setMode: (m: GuideMode) => (currentMode = m) };
}

describe("createEventQueue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sends at once when 10 events pile up", () => {
    const { queue, send } = setup();

    for (let i = 0; i < 10; i++) queue.push("wrong_tap", { intentKey: "login" });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toHaveLength(10);
  });

  it("sends what is left after 2 seconds", () => {
    const { queue, send } = setup();
    queue.push("run_started");
    queue.push("step_started", { intentKey: "id-check-info" });

    vi.advanceTimersByTime(1999);
    expect(send).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toHaveLength(2);
  });

  it("fills the base fields and adds no other keys", () => {
    const { queue, send, setMode } = setup("solo");
    queue.push("help_requested", { intentKey: "login" });
    setMode("guide");
    queue.push("intent_answer", { answer: "yes" });

    queue.flush();

    const [first, second] = send.mock.calls[0][0];
    expect(Object.keys(first).sort()).toEqual(
      ["appId", "clientTs", "intentKey", "mode", "runId", "scenarioId", "sessionId", "type"].sort(),
    );
    expect(first).toMatchObject({ ...base, mode: "solo", type: "help_requested", intentKey: "login" });
    expect(new Date(first.clientTs).toISOString()).toBe(first.clientTs);
    expect(second).toMatchObject({ mode: "guide", type: "intent_answer", answer: "yes" });
    expect(second).not.toHaveProperty("intentKey");
  });

  it("resolves flush even when sending fails", async () => {
    const { queue, send } = setup();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    send.mockRejectedValue(new Error("backend down"));
    queue.push("run_started");

    await expect(queue.flush()).resolves.toBeUndefined();
  });

  it("does not send an empty batch", async () => {
    const { queue, send, sendOnExit } = setup();

    await queue.flush();
    queue.flushOnExit();

    expect(send).not.toHaveBeenCalled();
    expect(sendOnExit).not.toHaveBeenCalled();
  });

  it("hands the remaining events to the exit sender and clears the timer", () => {
    const { queue, send, sendOnExit } = setup();
    queue.push("abandoned", { intentKey: "enter-pin" });

    queue.flushOnExit();
    vi.advanceTimersByTime(5000);

    expect(sendOnExit).toHaveBeenCalledTimes(1);
    expect(sendOnExit.mock.calls[0][0][0]).toMatchObject({ type: "abandoned", intentKey: "enter-pin" });
    expect(send).not.toHaveBeenCalled();
  });

  it("swallows an exit sender error", () => {
    const { queue, sendOnExit } = setup();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    sendOnExit.mockImplementation(() => {
      throw new Error("no beacon");
    });
    queue.push("abandoned");

    expect(() => queue.flushOnExit()).not.toThrow();
  });

  it("carries a menu-finding detail only when given", () => {
    const { queue, sendOnExit } = setup();
    queue.push("nav_started", { intentKey: "bills", detail: "keyword" });
    queue.push("nav_recovered", { intentKey: "bills" });
    queue.flushOnExit();
    const [events] = sendOnExit.mock.calls[0];
    expect(events[0]).toMatchObject({ type: "nav_started", intentKey: "bills", detail: "keyword" });
    expect(events[1]).not.toHaveProperty("detail");
  });
});
