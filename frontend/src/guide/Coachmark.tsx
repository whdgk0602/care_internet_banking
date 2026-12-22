"use client";

import { useEffect, useState } from "react";
import { findGuideElement, useGuideContext, useGuideState } from "./guideContext";

type Box = { top: number; left: number; width: number; height: number };

const HOLE_PADDING = 8;
/** How long guide mode waits for a missing target before it offers a way out. */
export const MISSING_TARGET_MS = 5000;
const BUBBLE_SPACE = 220;

function sameBox(a: Box | null, b: Box | null) {
  if (a === null || b === null) return a === b;
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
}

/**
 * Tracks where the element with this guide key is on screen. Returns null while it is
 * not rendered (e.g. right after a screen change) and picks it up as soon as it appears.
 */
function useTargetBox(key: string | null): Box | null {
  const [box, setBox] = useState<Box | null>(null);

  useEffect(() => {
    let frame: number | null = null;
    const measure = () => {
      frame = null;
      const el = key === null ? null : findGuideElement(key);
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
  }, [key]);

  return box;
}

/**
 * True once the target for this key has stayed off screen for MISSING_TARGET_MS. A bad mapping
 * would otherwise leave guide mode's full overlay up for good (review finding M1).
 */
function useTargetMissing(key: string | null, box: Box | null, active: boolean): boolean {
  const [missingKey, setMissingKey] = useState<string | null>(null);
  const waiting = active && key !== null && box === null;

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setMissingKey(key), MISSING_TARGET_MS);
    return () => clearTimeout(timer);
  }, [waiting, key]);

  return waiting && missingKey === key;
}

const panel = "fixed z-[1000] bg-black/60";

/** 을/를 for a Korean word: 을 after a final consonant (다음을, 확인을), 를 otherwise (보내기를). */
function objectParticle(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0 ? "을" : "를";
}

/** Once the value matches, the step's last action is its submit button: say so, by the button's own label. */
export const HANDOFF_TEXT = "이 단계는 안내가 확실하지 않아요. 가족이나 상담원에게 물어보세요.";

function bubbleText(guideText: string, submitReady: boolean, submitKey: string | null): string {
  if (!submitReady || submitKey === null) return guideText;
  const submit = findGuideElement(submitKey);
  // A disabled button cannot be pressed yet (e.g. a wrong bank chosen): keep the step's own guide.
  if (submit?.matches(":disabled")) return guideText;
  const label = submit?.textContent?.trim();
  return label ? `잘 넣었어요! 이제 '${label}'${objectParticle(label)} 눌러요.` : "잘 넣었어요! 이제 표시된 버튼을 눌러요.";
}

export function Coachmark() {
  const { machine, pulse, replay } = useGuideContext();
  const state = useGuideState();
  // On a hand-off step nothing is highlighted; the bubble still sits next to the step's element.
  const box = useTargetBox(state.completed ? null : (state.highlightKey ?? state.current?.elementKey ?? null));
  const targetMissing = useTargetMissing(state.highlightKey, box, !state.completed && state.mode === "guide");

  if (state.completed || state.current === null) return null;

  const showOverlay = state.mode === "guide" && !state.handoff;
  const showBubble = state.helpVisible && box !== null;
  const wrongTap = () => {
    machine.onTap(null);
    replay();
  };

  const hole = box && {
    top: Math.max(0, box.top - HOLE_PADDING),
    left: Math.max(0, box.left - HOLE_PADDING),
    width: box.width + HOLE_PADDING * 2,
    height: box.height + HOLE_PADDING * 2,
  };
  const { submitElementKey } = state.current;
  const submitReady = submitElementKey !== null && state.highlightKey === submitElementKey;
  const text = state.handoff ? HANDOFF_TEXT : bubbleText(state.current.intent.guideText, submitReady, submitElementKey);
  const placeBelow = box === null || box.top + box.height + BUBBLE_SPACE < window.innerHeight;

  return (
    <>
      {showOverlay &&
        (hole ? (
          <>
            {/* Four panels around the target leave a real hole: taps there reach the app. */}
            <div data-guide-ui="" data-testid="guide-overlay" onClick={wrongTap} className={panel}
              style={{ top: 0, left: 0, right: 0, height: hole.top }} />
            <div data-guide-ui="" data-testid="guide-overlay" onClick={wrongTap} className={panel}
              style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
            <div data-guide-ui="" data-testid="guide-overlay" onClick={wrongTap} className={panel}
              style={{ top: hole.top, left: 0, width: hole.left, height: hole.height }} />
            <div data-guide-ui="" data-testid="guide-overlay" onClick={wrongTap} className={panel}
              style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }} />
          </>
        ) : (
          <div data-guide-ui="" data-testid="guide-overlay" onClick={wrongTap} className={`${panel} inset-0`} />
        ))}

      {targetMissing && (
        <div data-guide-ui="" role="alert" className="fixed inset-x-4 bottom-8 z-[1001] mx-auto max-w-md rounded-2xl bg-white p-5 text-black shadow-2xl">
          <p className="text-[22px] font-bold leading-relaxed">안내할 버튼을 찾지 못했어요.</p>
          <button
            type="button"
            onClick={() => machine.setMode("solo")}
            className="mt-4 min-h-14 w-full rounded-xl bg-yellow-300 text-xl font-bold"
          >
            가이드 없이 계속하기
          </button>
        </div>
      )}

      {hole && !state.handoff && (showOverlay || showBubble) && (
        <div data-guide-ui="" data-testid="guide-ring" aria-hidden="true"
          className="guide-ring pointer-events-none fixed z-[1000] rounded-2xl border-4 border-yellow-300"
          style={hole} />
      )}

      {showBubble && (
        <div
          data-guide-ui=""
          role="status"
          aria-live="polite"
          className="fixed left-4 right-4 z-[1001] mx-auto max-w-md"
          style={
            placeBelow
              ? { top: box.top + box.height + HOLE_PADDING + 12 }
              : { bottom: window.innerHeight - box.top + HOLE_PADDING + 12 }
          }
        >
          <div key={pulse} className="guide-pulse rounded-2xl border-4 border-yellow-300 bg-white p-5 text-black shadow-2xl">
            {state.current.intent.moneyCritical && (
              <p className="mb-2 text-xl font-bold text-amber-800">돈이 오가는 단계예요. 천천히 확인해요.</p>
            )}
            <p className="text-[22px] font-bold leading-relaxed">{text}</p>
            <button
              type="button"
              onClick={replay}
              className="mt-4 min-h-14 w-full rounded-xl border-2 border-black text-xl font-bold"
            >
              다시 보기
            </button>
          </div>
        </div>
      )}

      {state.mode === "solo" && (
        <div data-guide-ui="" className="fixed inset-x-0 bottom-0 z-[1001] bg-white/95 p-4 shadow-[0_-4px_16px_rgba(0,0,0,0.15)]">
          <div className="mx-auto flex max-w-md gap-3">
          {!state.helpVisible && (
            <button
              type="button"
              onClick={() => machine.requestHelp()}
              className="min-h-14 flex-1 rounded-xl bg-yellow-300 text-xl font-bold text-black"
            >
              도와주세요
            </button>
          )}
          <button
            type="button"
            onClick={() => machine.setMode("guide")}
            className="min-h-14 flex-1 rounded-xl border-2 border-black bg-white text-xl font-bold text-black"
          >
            가이드로 돌아가기
          </button>
          </div>
        </div>
      )}
    </>
  );
}
