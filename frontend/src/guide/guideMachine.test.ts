import { describe, expect, it } from "vitest";
import { createGuideMachine } from "./guideMachine";
import type { ResolvedStep } from "./resolveSteps";
import type { GuideEventType, GuideMode } from "./types";

type Emitted = { type: GuideEventType; intentKey?: string; answer?: string };

function step(
  key: string,
  completion: ResolvedStep["intent"]["completion"],
  submitElementKey: string | null = null,
  extra: Partial<ResolvedStep> & { moneyCritical?: boolean } = {},
): ResolvedStep {
  const { moneyCritical = false, ...rest } = extra;
  return {
    intent: { key, guideText: `${key} 안내`, moneyCritical, completion },
    screen: `screen-${key}`,
    elementKey: key,
    submitElementKey,
    stage: 0,
    confidence: null,
    ...rest,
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

describe("money-step hand-off", () => {
  function handoffSetup() {
    const steps = [
      step("a", { type: "tap" }, null, { stage: 0 }),
      step("pin", { type: "value", expected: "5678" }, "pin-ok", { stage: 1, moneyCritical: true, confidence: 0.5 }),
      step("c", { type: "tap" }, null, { stage: 2 }),
    ];
    const emitted: Emitted[] = [];
    const machine = createGuideMachine({ steps, mode: "guide", emit: (type, extra) => emitted.push({ type, ...extra }) });
    return { machine, emitted };
  }

  it("does not point at anything on a money step the AI is unsure about", () => {
    const { machine } = handoffSetup();
    machine.onTap("a");

    expect(machine.state()).toMatchObject({ handoff: true, highlightKey: null });
  });

  it("records no wrong taps there, and still completes when the person does it right", () => {
    const { machine, emitted } = handoffSetup();
    machine.onTap("a");
    machine.onTap("elsewhere");
    machine.onTap("pin");
    machine.onValue("pin", "5678");

    expect(machine.state().highlightKey).toBeNull();
    machine.onTap("pin-ok");

    expect(emitted.filter((e) => e.type === "wrong_tap")).toEqual([]);
    expect(machine.state()).toMatchObject({ index: 2, handoff: false, highlightKey: "c" });
  });
});

describe("solo mode taps that are not mistakes (review M2)", () => {
  function soloSetup() {
    const steps = [
      step("open", { type: "tap" }, null, { stage: 0 }),
      step("bank", { type: "tap" }, null, { stage: 1 }),
      step("account", { type: "value", expected: "321" }, null, { stage: 1 }),
      step("amount", { type: "value", expected: "500" }, "amount-next", { stage: 1 }),
      step("confirm", { type: "tap" }, null, { stage: 2 }),
    ];
    const emitted: Emitted[] = [];
    const machine = createGuideMachine({ steps, mode: "solo", emit: (type, extra) => emitted.push({ type, ...extra }) });
    const wrong = () => emitted.filter((e) => e.type === "wrong_tap").length;
    return { machine, wrong };
  }

  it("does not count a tap on another task of the same stage", () => {
    const { machine, wrong } = soloSetup();
    machine.onTap("open");
    machine.onTap("account"); // typing the account before choosing the bank
    machine.onTap("amount-next");

    expect(wrong()).toBe(0);
  });

  it("does not count a tap on a step already done", () => {
    const { machine, wrong } = soloSetup();
    machine.onTap("open");
    machine.onTap("bank");
    machine.onTap("bank"); // choosing the same bank again

    expect(wrong()).toBe(0);
  });

  it("still counts a tap outside the current stage", () => {
    const { machine, wrong } = soloSetup();
    machine.onTap("open");
    machine.onTap("confirm");
    machine.onTap("decoy");

    expect(wrong()).toBe(2);
  });
});

describe("stepKeys", () => {
  it("lists every element and submit key of the run, once", () => {
    const { machine } = setup({ submitForB: "b-ok" });

    expect(machine.stepKeys()).toEqual(["a", "b", "b-ok", "c"]);
  });
});
