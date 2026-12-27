"use client";

import { useEffect } from "react";
import { locate } from "@/guide/locator";
import { useTargetBox } from "@/guide/useTargetBox";
import type { NavState } from "./navigatorMachine";

const RING_PADDING = 8;
const BUBBLE_SPACE = 200;

/**
 * Rings the element the navigator points at and explains it in a bubble. Nothing here covers the
 * app: every tap reaches it, on the route or off it. A popup or a detour gets an amber bubble.
 */
export function NavigatorOverlay({ state }: { state: NavState }) {
  const visible = state.kind !== "waiting" && state.kind !== "arrived";
  const pointRef = visible ? state.pointRef : null;
  const box = useTargetBox(pointRef, locate);

  // A target below the fold (a long menu list) is brought on screen; one already visible stays put.
  useEffect(() => {
    if (pointRef !== null) locate(pointRef)?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [pointRef]);
  if (!visible) return null;

  const ring = box && {
    top: Math.max(0, box.top - RING_PADDING),
    left: Math.max(0, box.left - RING_PADDING),
    width: box.width + RING_PADDING * 2,
    height: box.height + RING_PADDING * 2,
  };
  const warn = state.kind === "popup" || state.kind === "offPath";
  const placeBelow = ring !== null && ring.top + ring.height + BUBBLE_SPACE < window.innerHeight;
  const place = ring === null ? { top: 16 } : placeBelow ? { top: ring.top + ring.height + 12 } : { top: 16 };

  return (
    <>
      {ring && (
        <div
          data-guide-ui=""
          data-testid="nav-ring"
          aria-hidden="true"
          className={`guide-ring pointer-events-none fixed z-[1000] rounded-2xl border-4 ${warn ? "border-amber-400" : "border-yellow-300"}`}
          style={ring}
        />
      )}
      <div
        data-guide-ui=""
        data-testid="nav-bubble"
        data-nav-kind={state.kind}
        data-nav-point={state.pointRef ?? undefined}
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed left-4 right-4 z-[1001] mx-auto max-w-md"
        style={place}
      >
        <div
          className={`rounded-2xl border-4 p-4 shadow-2xl ${warn ? "border-amber-400 bg-amber-50" : "border-yellow-300 bg-white"}`}
        >
          <p className="text-[22px] font-bold leading-relaxed text-black">{state.text}</p>
        </div>
      </div>
    </>
  );
}
