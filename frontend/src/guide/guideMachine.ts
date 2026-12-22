import { needsHandoff, type ResolvedStep } from "./resolveSteps";
import type { GuideEventType, GuideMode } from "./types";

export type GuideState = {
  index: number;
  current: ResolvedStep | null;
  /** The element the coachmark points at: the step's element, or its submit button once the value matches. */
  highlightKey: string | null;
  mode: GuideMode;
  helpVisible: boolean;
  completed: boolean;
  /** True once help was requested at least once in this run (solo mode). */
  usedHelp: boolean;
  /** The current step is a money step the AI is unsure about: no pointing, send the person to family or staff. */
  handoff: boolean;
};

export type GuideEmit = (type: GuideEventType, extra?: { intentKey?: string; answer?: string }) => void;

export interface GuideMachine {
  state(): GuideState;
  onTap(elementKey: string | null): void;
  onValue(elementKey: string, value: string): void;
  requestHelp(): void;
  setMode(mode: GuideMode): void;
  /** Every element and submit key the run can use, so the UI can tell which one a tap landed on. */
  stepKeys(): string[];
  subscribe(fn: (s: GuideState) => void): () => void;
}

const digitsOnly = (value: string) => value.replace(/\D/g, "");

/**
 * Pure state machine for one guided run. It knows nothing about the DOM: the UI layer
 * reports taps and values, and the machine decides progress and emits measurement events.
 * Every change produces a new state object, so React can subscribe with useSyncExternalStore.
 */
export function createGuideMachine(opts: {
  steps: ResolvedStep[];
  mode: GuideMode;
  emit: GuideEmit;
}): GuideMachine {
  const { steps, emit } = opts;
  if (steps.length === 0) throw new Error("A guide needs at least one step");

  const listeners = new Set<(s: GuideState) => void>();
  let valueMatched = false;
  const highlightFor = (step: ResolvedStep) => (needsHandoff(step) ? null : step.elementKey);
  const keysOf = (step: ResolvedStep) => (step.submitElementKey ? [step.elementKey, step.submitElementKey] : [step.elementKey]);
  const allKeys = [...new Set(steps.flatMap(keysOf))];
  let state: GuideState = {
    index: 0,
    current: steps[0],
    highlightKey: highlightFor(steps[0]),
    mode: opts.mode,
    helpVisible: opts.mode === "guide",
    completed: false,
    usedHelp: false,
    handoff: needsHandoff(steps[0]),
  };

  /** In solo mode, taps on finished steps or on other tasks of the same stage are a person's own order, not mistakes. */
  function isFreeTap(elementKey: string | null): boolean {
    if (elementKey === null || state.mode !== "solo") return false;
    const stage = state.current!.stage;
    return steps.some(
      (s, i) => (i < state.index || s.stage === stage) && keysOf(s).includes(elementKey),
    );
  }

  function update(patch: Partial<GuideState>) {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn(state));
  }

  function completeStep() {
    const step = state.current!;
    emit("step_completed", { intentKey: step.intent.key });
    valueMatched = false;

    const nextIndex = state.index + 1;
    if (nextIndex >= steps.length) {
      update({ index: nextIndex, current: null, highlightKey: null, helpVisible: false, completed: true, handoff: false });
      emit("scenario_completed");
      return;
    }
    const next = steps[nextIndex];
    update({
      index: nextIndex,
      current: next,
      highlightKey: highlightFor(next),
      helpVisible: state.mode === "guide",
      handoff: needsHandoff(next),
    });
    emit("step_started", { intentKey: next.intent.key });
  }

  emit("run_started");
  emit("step_started", { intentKey: steps[0].intent.key });

  return {
    state: () => state,

    onTap(elementKey) {
      if (state.completed) return;
      const step = state.current!;
      const isValueStep = step.intent.completion.type === "value";

      if (isValueStep) {
        if (valueMatched && step.submitElementKey !== null && elementKey === step.submitElementKey) {
          completeStep();
          return;
        }
        // Pressing the number pad of the current input is progress, not a mistake.
        if (elementKey === step.elementKey) return;
      } else if (elementKey === step.elementKey) {
        completeStep();
        return;
      }
      // No guide was given on a hand-off step, so nothing there can be "wrong".
      if (state.handoff || isFreeTap(elementKey)) return;
      // Never block or punish: the guide stays as it is; only the count is recorded.
      emit("wrong_tap", { intentKey: step.intent.key });
    },

    onValue(elementKey, value) {
      if (state.completed) return;
      const step = state.current!;
      const completion = step.intent.completion;
      if (completion.type !== "value" || elementKey !== step.elementKey) return;

      const matches = digitsOnly(value) === digitsOnly(completion.expected);
      if (step.submitElementKey === null) {
        if (matches) completeStep();
        return;
      }
      if (matches !== valueMatched) {
        valueMatched = matches;
        if (!state.handoff) update({ highlightKey: matches ? step.submitElementKey : step.elementKey });
      }
    },

    requestHelp() {
      if (state.completed || state.mode === "guide") return;
      emit("help_requested", { intentKey: state.current!.intent.key });
      update({ helpVisible: true, usedHelp: true });
    },

    setMode(mode) {
      if (mode === state.mode) return;
      update({ mode, helpVisible: !state.completed && mode === "guide" });
    },

    stepKeys: () => allKeys,

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
