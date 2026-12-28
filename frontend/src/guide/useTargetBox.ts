"use client";

import { useEffect, useState } from "react";
import { findGuideElement } from "./guideContext";

export type Box = { top: number; left: number; width: number; height: number };

function sameBox(a: Box | null, b: Box | null) {
  if (a === null || b === null) return a === b;
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
}

/**
 * Tracks where the element with this key (a guide key, or a locator ref with `locate`) is on screen. Returns null while it is
 * not rendered (e.g. right after a screen change) and picks it up as soon as it appears.
 */
export function useTargetBox(
  key: string | null,
  find: (key: string) => HTMLElement | null = findGuideElement,
): Box | null {
  const [box, setBox] = useState<Box | null>(null);

  useEffect(() => {
    let frame: number | null = null;
    const measure = () => {
      frame = null;
      const el = key === null ? null : find(key);
      let next: Box | null = null;
      if (el) {
        const r = el.getBoundingClientRect();
        next = { top: r.top, left: r.left, width: r.width, height: r.height };
      }
      setBox((prev) => (sameBox(prev, next) ? prev : next));
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(measure);
    };

    measure();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [key, find]);

  return box;
}
