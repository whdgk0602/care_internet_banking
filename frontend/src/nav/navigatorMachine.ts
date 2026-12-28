import { clueOf, clueText, nameOf, withCopula } from "./clues";
import type { NavRoute, ScreenNow } from "./types";

export type NavKind = "waiting" | "onPath" | "popup" | "offPath" | "arrived";

export type NavState = {
  kind: NavKind;
  /** The element to point at, or null when there is nothing to point at. */
  pointRef: string | null;
  text: string;
  /** Taps on an element so far in this run. */
  taps: number;
  /** How many times the person wandered off the route (several off-route screens in a row count once). */
  offPathCount: number;
};

export type NavEmitType = "nav_started" | "nav_off_path" | "nav_recovered" | "nav_popup_closed" | "nav_arrived";

export type NavEmit = (type: NavEmitType, detail?: string) => void;

export interface Navigator {
  /** Report the screen as it is now; returns the new state. */
  update(now: ScreenNow): NavState;
  /** Report a tap; null for a tap that landed on no element. Never blocks anything. */
  onTap(ref: string | null): void;
  state(): NavState;
  subscribe(fn: (s: NavState) => void): () => void;
}

export const POPUP_NO_CLOSE_TEXT = "창을 닫으면 계속할 수 있어요.";
export const OFF_PATH_NO_BACK_TEXT = "처음 화면으로 돌아가 볼까요?";
export const OFF_PATH_HOME_TAB_TEXT = "여기는 다른 화면이에요. 아래 '홈'을 눌러 처음 화면으로 가요.";

/** How to get back on an off-route screen: its back button, else the home tab, else just say so. */
function wayBack(refs: string[]): { pointRef: string | null; text: string } {
  const back = refs.find((ref) => clueOf(ref) === "back");
  if (back) return { pointRef: back, text: clueText("back", nameOf(back)) };
  const home = refs.find((ref) => clueOf(ref) === "tab" && nameOf(ref) === "홈");
  if (home) return { pointRef: home, text: OFF_PATH_HOME_TAB_TEXT };
  return { pointRef: null, text: OFF_PATH_NO_BACK_TEXT };
}

/**
 * Pure state machine for one way-finding run. Unlike the transfer guide it knows which screen is
 * showing, so it can tell a popup, a detour and arrival apart. It points and explains; it never
 * blocks a tap, because getting lost and coming back is part of the practice.
 */
export function createNavigator(opts: { route: NavRoute; emit: NavEmit }): Navigator {
  const { route, emit } = opts;
  const listeners = new Set<(s: NavState) => void>();
  let state: NavState = { kind: "waiting", pointRef: null, text: "", taps: 0, offPathCount: 0 };
  let started = false;
  /** Off the route since the last route screen, popups in between included. */
  let lost = false;

  /** Back on the route or at the destination after a detour. */
  function found() {
    if (lost) {
      lost = false;
      emit("nav_recovered");
    }
  }

  function set(patch: Partial<NavState>): NavState {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn(state));
    return state;
  }

  /** The latest route step for this screen: a person who skipped ahead resumes from there. */
  function stepIndexOf(title: string): number {
    for (let i = route.steps.length - 1; i >= 0; i--) {
      if (route.steps[i].screen === title) return i;
    }
    return -1;
  }

  function update(now: ScreenNow): NavState {
    if (state.kind === "arrived") return state;
    if (!started) {
      started = true;
      emit("nav_started");
    }
    const previous = state.kind;

    if (now.popup) {
      const close = now.refs.find((ref) => clueOf(ref) === "close") ?? null;
      return set({ kind: "popup", pointRef: close, text: close ? clueText("close", nameOf(close)) : POPUP_NO_CLOSE_TEXT });
    }
    if (previous === "popup") emit("nav_popup_closed");

    if (now.title === route.targetScreen) {
      found();
      emit("nav_arrived", String(state.taps));
      return set({ kind: "arrived", pointRef: null, text: `찾았어요! 여기가 ${withCopula(route.targetScreen)}.` });
    }

    const index = stepIndexOf(now.title);
    if (index >= 0) {
      found();
      const ref = route.steps[index].elementRef;
      return set({ kind: "onPath", pointRef: ref, text: clueText(clueOf(ref), nameOf(ref)) });
    }

    const offPathCount = lost ? state.offPathCount : state.offPathCount + 1;
    if (!lost) emit("nav_off_path", now.title);
    lost = true;
    return set({ kind: "offPath", ...wayBack(now.refs), offPathCount });
  }

  return {
    update,
    onTap(ref) {
      if (ref === null || state.kind === "arrived") return;
      state = { ...state, taps: state.taps + 1 };
    },
    state: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
