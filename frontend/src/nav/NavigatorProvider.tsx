"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { refOf, takeSnapshot } from "@/guide/locator";
import { createNavigator, type NavEmit } from "./navigatorMachine";
import { NavigatorOverlay } from "./NavigatorOverlay";
import type { NavRoute } from "./types";

/** The screen must stay still this long before the navigator reads it, so half-drawn screens are skipped. */
export const NAV_SETTLE_MS = 600;

type Sinks = { emit?: NavEmit; onArrive?: (taps: number) => void };

/** A navigator whose events go to whatever callbacks the latest render handed over. */
function linkedNavigator(route: NavRoute) {
  let sinks: Sinks = {};
  const nav = createNavigator({ route, emit: (type, detail) => sinks.emit?.(type, detail) });
  return {
    nav,
    connect(next: Sinks) {
      sinks = next;
    },
    arrived(taps: number) {
      sinks.onArrive?.(taps);
    },
  };
}

/**
 * Runs the navigator over whatever app is inside: it reads the screen each time it settles (title,
 * popup, refs), counts taps on located elements, and shows the overlay. It never blocks a tap.
 * Give it a new `key` for a new route.
 */
export function NavigatorProvider({
  route,
  emit,
  onArrive,
  children,
}: {
  route: NavRoute;
  emit?: NavEmit;
  onArrive?: (taps: number) => void;
  children: ReactNode;
}) {
  const [link] = useState(() => linkedNavigator(route));
  const { nav } = link;
  useEffect(() => {
    link.connect({ emit, onArrive });
  });
  const state = useSyncExternalStore(nav.subscribe, nav.state, nav.state);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const read = () => {
      timer = null;
      const snapshot = takeSnapshot();
      if (snapshot.elements.length === 0) return;
      const before = nav.state().kind;
      const after = nav.update({ title: snapshot.title, popup: snapshot.popup === true, refs: snapshot.elements.map((e) => e.ref) });
      if (before !== "arrived" && after.kind === "arrived") link.arrived(after.taps);
    };
    const schedule = () => {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(read, NAV_SETTLE_MS);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    // Capture phase, before the app reacts; refOf ignores the guide's own UI.
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element) nav.onTap(refOf(e.target));
    };
    document.addEventListener("click", onClick, true);
    schedule();
    return () => {
      if (timer !== null) clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("click", onClick, true);
    };
  }, [nav, link]);

  return (
    <>
      {children}
      <NavigatorOverlay state={state} />
    </>
  );
}
