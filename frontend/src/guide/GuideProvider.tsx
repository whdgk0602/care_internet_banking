"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Coachmark } from "./Coachmark";
import { findGuideElement, GuideContext, readGuideValue } from "./guideContext";
import type { GuideMachine, GuideState } from "./guideMachine";

export { useGuideState } from "./guideContext";

const INTERACTIVE = "button, a, input, select, textarea, [role='button']";

function nextFrame(cb: () => void) {
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => cb());
  else setTimeout(cb, 0);
}

/** In guide mode only the highlighted element (or the current input area) may receive the tap. */
function isAllowed(s: GuideState, key: string | null): boolean {
  if (key === null || s.current === null) return false;
  if (key === s.highlightKey) return true;
  return s.current.intent.completion.type === "value" && key === s.current.elementKey;
}

/**
 * Drop-in guide module. Wrap any screen whose elements carry data-guide-key and it
 * works: it listens on document in the capture phase, so the host app needs no other
 * changes. It never presses anything for the user; it only watches, points and blocks
 * mis-taps in guide mode.
 */
export function GuideProvider({ machine, children }: { machine: GuideMachine; children: ReactNode }) {
  const [pulse, setPulse] = useState(0);
  const replay = useCallback(() => setPulse((p) => p + 1), []);

  useEffect(() => {
    let disposed = false;

    // Read the value one frame later, after the host app has re-rendered from this tap.
    const reportValueSoon = () =>
      nextFrame(() => {
        if (disposed) return;
        const s = machine.state();
        if (s.completed || !s.current || s.current.intent.completion.type !== "value") return;
        const el = findGuideElement(s.current.elementKey);
        if (el) machine.onValue(s.current.elementKey, readGuideValue(el));
      });

    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target || target.closest("[data-guide-ui]")) return;
      const keyed = target.closest<HTMLElement>("[data-guide-key]");
      if (!keyed && !target.closest(INTERACTIVE)) return; // a tap on empty space is not a mistake
      const key = keyed?.dataset.guideKey ?? null;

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
