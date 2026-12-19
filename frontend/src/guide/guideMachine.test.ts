import { describe, expect, it } from "vitest";
import { createGuideMachine } from "./guideMachine";
import type { ResolvedStep } from "./resolveSteps";
import type { GuideEventType, GuideMode } from "./types";

type Emitted = { type: GuideEventType; intentKey?: string; answer?: string };

function step(
  key: string,
  completion: ResolvedStep["intent"]["completion"],
  submitElementKey: string | null = null,
): ResolvedStep {
  return {
    intent: { key, guideText: `${key} 안내`, moneyCritical: false, completion },
    screen: `screen-${key}`,
    elementKey: key,
    submitElementKey,
  };
}

/** Three steps: tap `a` / value `b` (expected 5678) / tap `c`. */
function setup(opts: { mode?: GuideMode; submitForB?: string } = {}) {
  const steps = [
    step("a", { type: "tap" }),
    step("b", { type: "value", expected: "5678" }, opts.submitForB ?? null),
    step("c", { type: "tap" }),
  ];
  const emitted: Emitted[] = [];
  const machine = createGuideMachine({
    steps,
    mode: opts.mode ?? "guide",
    emit: (type, extra) => emitted.push({ type, ...extra }),
  });
  const types = () => emitted.map((e) => e.type);
  const count = (t: GuideEventType) => emitted.filter((e) => e.type === t).length;
  return { machine, emitted, types, count };
}

describe("createGuideMachine", () => {
  it("emits run_started then the first step_started on creation", () => {
    const { machine, emitted, types } = setup();

    expect(types()).toEqual(["run_started", "step_started"]);
    expect(emitted[1].intentKey).toBe("a");
    expect(machine.state()).toMatchObject({ index: 0, highlightKey: "a", completed: false });
  });

  it("completes a tap step when its element is tapped", () => {
    const { machine, emitted, types } = setup();

    machine.onTap("a");

    expect(machine.state().index).toBe(1);
    expect(types().slice(2)).toEqual(["step_completed", "step_started"]);
    expect(emitted[2].intentKey).toBe("a");
    expect(emitted[3].intentKey).toBe("b");
  });

  it("completes a value step only when the digits match", () => {
    const { machine } = setup();
    machine.onTap("a");

    machine.onValue("b", "56");
    expect(machine.state().index).toBe(1);

    machine.onValue("b", "5,678");
    expect(machine.state().index).toBe(2);
  });

  it("does not count taps inside the current input area as wrong taps", () => {
    const { machine, count } = setup();
    machine.onTap("a");

    machine.onTap("b");

    expect(count("wrong_tap")).toBe(0);
  });

  it("moves the highlight to the submit button once the value matches", () => {
    const { machine, count } = setup({ submitForB: "next" });
    machine.onTap("a");

    machine.onTap("next"); // before the value matches
    expect(count("wrong_tap")).toBe(1);
    expect(machine.state().index).toBe(1);

    machine.onValue("b", "5678");
    expect(machine.state()).toMatchObject({ index: 1, highlightKey: "next" });

    machine.onTap("next");
    expect(machine.state()).toMatchObject({ index: 2, highlightKey: "c" });
  });

  it("moves the highlight back when a matched value is edited away", () => {
    const { machine } = setup({ submitForB: "next" });
    machine.onTap("a");
    machine.onValue("b", "5678");

    machine.onValue("b", "567");

    expect(machine.state().highlightKey).toBe("b");
  });

  it("records repeated wrong taps without blocking or throwing", () => {
    const { machine, emitted, count } = setup();

    for (let i = 0; i < 5; i++) machine.onTap("x");

    expect(machine.state().index).toBe(0);
    expect(count("wrong_tap")).toBe(5);
    expect(emitted.filter((e) => e.type === "wrong_tap").every((e) => e.intentKey === "a")).toBe(true);
  });

  it("counts a tap on nothing as a wrong tap", () => {
    const { machine, count } = setup();

    machine.onTap(null);

    expect(count("wrong_tap")).toBe(1);
  });

  it("emits scenario_completed exactly once even when the last button is tapped twice", () => {
    const { machine, count } = setup();
    machine.onTap("a");
    machine.onValue("b", "5678");

    machine.onTap("c");
    machine.onTap("c");

    expect(count("scenario_completed")).toBe(1);
    expect(count("wrong_tap")).toBe(0);
    expect(machine.state()).toMatchObject({ completed: true, current: null, highlightKey: null });
  });

  it("hides help in solo mode until it is requested, and again on the next step", () => {
    const { machine, count } = setup({ mode: "solo" });
    expect(machine.state().helpVisible).toBe(false);

    machine.requestHelp();
    expect(machine.state()).toMatchObject({ helpVisible: true, usedHelp: true });
    expect(count("help_requested")).toBe(1);

    machine.onTap("a");
    expect(machine.state()).toMatchObject({ helpVisible: false, usedHelp: true });
  });

  it("always shows help in guide mode", () => {
    const { machine } = setup({ mode: "solo" });

    machine.setMode("guide");
    expect(machine.state()).toMatchObject({ mode: "guide", helpVisible: true });

    machine.onTap("a");
    expect(machine.state().helpVisible).toBe(true);
  });

  it("notifies subscribers with a new state object, and stops after unsubscribe", () => {
    const { machine } = setup();
    const seen: number[] = [];
    const before = machine.state();
    const unsubscribe = machine.subscribe((s) => seen.push(s.index));

    machine.onTap("a");
    unsubscribe();
    machine.onValue("b", "5678");

    expect(seen).toEqual([1]);
    expect(machine.state()).not.toBe(before);
  });
});
