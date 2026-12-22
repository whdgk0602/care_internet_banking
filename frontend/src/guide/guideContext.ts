"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { GuideMachine, GuideState } from "./guideMachine";
import { locate } from "./locator";

export type GuideContextValue = {
  machine: GuideMachine;
  /** Increments to replay the bubble's attention animation (다시 보기, or after a wrong tap). */
  pulse: number;
  replay: () => void;
};

export const GuideContext = createContext<GuideContextValue | null>(null);

export function useGuideContext(): GuideContextValue {
  const value = useContext(GuideContext);
  if (!value) throw new Error("useGuideContext must be used inside <GuideProvider>");
  return value;
}

export function useGuideState(): GuideState {
  const { machine } = useGuideContext();
  return useSyncExternalStore(machine.subscribe, machine.state, machine.state);
}

/**
 * Finds the on-screen element for a mapping key: a semantic locator ("@button:보내기") for apps
 * without guide ids, otherwise the element the app marked with data-guide-key.
 */
export function findGuideElement(key: string): HTMLElement | null {
  if (key.startsWith("@")) return locate(key);
  return document.querySelector<HTMLElement>(`[data-guide-key="${CSS.escape(key)}"]`);
}

/** The element's current value: an input's .value, otherwise its data-guide-value attribute. */
export function readGuideValue(el: HTMLElement): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.value;
  return el.getAttribute("data-guide-value") ?? "";
}
