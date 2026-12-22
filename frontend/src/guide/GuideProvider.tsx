"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Coachmark } from "./Coachmark";
import { findGuideElement, GuideContext, readGuideValue } from "./guideContext";
import type { GuideMachine, GuideState } from "./guideMachine";

export { useGuideState } from "./guideContext";

const INTERACTIVE = "button, a, input, select, textarea, [role='button']";

/**
 * Runs right after the host app has handled this tap and React has committed it. Not a frame
 * callback: a slow or throttled device can draw its next frame after a PIN screen has already
 * moved on (300ms), and the last digit would never be read.
 */
function afterThisTap(cb: () => void) {
  setTimeout(cb, 0);
}

/** In guide mode only the highlighted element (or the current input area) may receive the tap. */
function isAllowed(s: GuideState, key: string | null): boolean {
  if (s.handoff) return true; // not guiding this step, so nothing to block
  if (key === null || s.current === null) return false;
  if (key === s.highlightKey) return true;
  return s.current.intent.completion.type === "value" && key === s.current.elementKey;
}

/**
 * The step key whose element contains the tapped target: works for data-guide-key and for
 * semantic locators alike. The innermost match wins (a button inside a keyed area).
 */
function keyOfTarget(target: Element, keys: string[]): string | null {
  let best: { key: string; el: HTMLElement } | null = null;
  for (const key of keys) {
    const el = findGuideElement(key);
    if (el && el.contains(target) && (best === null || best.el.contains(el))) best = { key, el };
  }
  return best?.key ?? null;
}

/**
 * Drop-in guide module. Wrap any screen, with guide keys or without (semantic locators), and it
 * works: it listens on document in the capture phase, so the host app needs no other
 * changes. It never presses anything for the user; it only watches, points and blocks
 * mis-taps in guide mode.
 */
export function GuideProvider({ machine, children }: { machine: GuideMachine; children: ReactNode }) {
  const [pulse, setPulse] = useState(0);
  const replay = useCallback(() => setPulse((p) => p + 1), []);

  useEffect(() => {
    let disposed = false;

    // Read the value after the host app has re-rendered from this tap.
    const reportValueSoon = () =>
      afterThisTap(() => {
        if (disposed) return;
        const s = machine.state();
        if (s.completed || !s.current || s.current.intent.completion.type !== "value") return;
        const el = findGuideElement(s.current.elementKey);
        if (el) machine.onValue(s.current.elementKey, readGuideValue(el));
      });

    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target || target.closest("[data-guide-ui]")) return;
      const key =
        keyOfTarget(target, machine.stepKeys()) ??
        target.closest<HTMLElement>("[data-guide-key]")?.dataset.guideKey ??
        null;
      if (key === null && !target.closest(INTERACTIVE)) return; // a tap on empty space is not a mistake

      // A submit tap can come before the next frame reads the value: read it now, so a fast
      // "다음" right after the last digit is not taken for a wrong tap.
      const before = machine.state();
      if (before.current?.intent.completion.type === "value" && key === before.current.submitElementKey) {
        const field = findGuideElement(before.current.elementKey);
        if (field) machine.onValue(before.current.elementKey, readGuideValue(field));
      }

      const s = machine.state();
      if (s.mode === "guide" && !s.completed && !isAllowed(s, key)) {
        // Keep the host app from acting on a wrong tap; show the same guide again.
        e.preventDefault();
        e.stopPropagation();
        replay();
      }
      machine.onTap(key);
      reportValueSoon();
    };
    const onInput = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-guide-ui]")) return;
      reportValueSoon();
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("input", onInput, true);
    return () => {
      disposed = true;
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("input", onInput, true);
    };
  }, [machine, replay]);

  const value = useMemo(() => ({ machine, pulse, replay }), [machine, pulse, replay]);

  return (
    <GuideContext.Provider value={value}>
      {children}
      <Coachmark />
    </GuideContext.Provider>
  );
}
