"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { refOf, takeSnapshot, type ScreenSnapshot } from "@/guide/locator";
import { ADMIN_TOKEN_KEY, putScreens, type ScreenTransition } from "@/lib/adminApi";
import { ApiError } from "@/lib/api";

/** The screen must stay still this long before it is recorded, so half-drawn screens are skipped. */
export const CAPTURE_SETTLE_MS = 600;

type SendState = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; count: number } | { kind: "error"; text: string };

/**
 * Title + structure, like the server's AI cache key: same buttons under another title is another
 * screen, and a popup over a screen is another screen than the screen alone.
 */
const keyOf = (s: ScreenSnapshot) => `${s.popup ? "popup\n" : ""}${s.title}\n${s.elements.map((e) => e.ref).sort().join("\n")}`;

const noSubscribe = () => () => {};
/** The server cannot see sessionStorage: "unknown" there, so the first client render matches it. */
const serverToken = () => undefined;

function readToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * Capture mode: while the owner walks through a demo app once, records each new screen's
 * structure (roles and names only, digit runs masked) and sends them to the server for the AI.
 * The panel is guide UI (data-guide-ui), so it never appears in its own snapshots.
 */
export function CaptureRecorder({ appId }: { appId: string }) {
  const token = useSyncExternalStore(noSubscribe, readToken, serverToken);
  const [screens, setScreens] = useState<ScreenSnapshot[]>([]);
  const [send, setSend] = useState<SendState>({ kind: "idle" });
  /** Screen key → its index in `screens`. */
  const seen = useRef(new Map<string, number>());
  /** The links between screens, the app's map: which tap on which screen led where. */
  const links = useRef<ScreenTransition[]>([]);
  const current = useRef<number | null>(null);
  /** The recorded screens by index, readable at tap time (the state above updates later). */
  const byIndex = useRef<ScreenSnapshot[]>([]);
  /** The last tap on an element, waiting to see which screen it leads to. */
  const pendingTap = useRef<{ from: number; ref: string } | null>(null);

  const record = useCallback(() => {
    const snapshot = takeSnapshot();
    if (snapshot.elements.length === 0) return;
    const key = keyOf(snapshot);
    let index = seen.current.get(key);
    if (index === undefined) {
      index = seen.current.size;
      seen.current.set(key, index);
      byIndex.current = [...byIndex.current, snapshot];
      setScreens((prev) => [...prev, snapshot]);
    }
    const tap = pendingTap.current;
    pendingTap.current = null;
    if (tap && tap.from !== index) {
      const to = index;
      if (!links.current.some((l) => l.from === tap.from && l.elementRef === tap.ref && l.to === to)) {
        links.current = [...links.current, { from: tap.from, elementRef: tap.ref, to }];
      }
    }
    current.current = index;
  }, []);

  useEffect(() => {
    if (!token) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(record, CAPTURE_SETTLE_MS);
    };
    const observer = new MutationObserver((mutations) => {
      // Changes inside the panel itself (its counter) are not a new app screen.
      if (mutations.every((m) => m.target instanceof Element ? m.target.closest("[data-guide-ui]") : m.target.parentElement?.closest("[data-guide-ui]"))) return;
      schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    // Capture phase, before the app reacts: remember which element was tapped on which screen.
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target || target.closest("[data-guide-ui]") || current.current === null) return;
      const ref = refOf(target);
      if (!ref) return;
      // A tap faster than the settle time lands on a screen not recorded yet: its link would name the
      // wrong screen (and the server would refuse the whole upload), so it is left out.
      const on = byIndex.current[current.current];
      pendingTap.current = on?.elements.some((e) => e.ref === ref) ? { from: current.current, ref } : null;
    };
    document.addEventListener("click", onClick, true);
    schedule();
    return () => {
      document.removeEventListener("click", onClick, true);
      observer.disconnect();
      if (timer !== null) clearTimeout(timer);
    };
  }, [token, record]);

  const restart = () => {
    seen.current = new Map();
    byIndex.current = [];
    links.current = [];
    current.current = null;
    pendingTap.current = null;
    setScreens([]);
    setSend({ kind: "idle" });
    setTimeout(record, CAPTURE_SETTLE_MS);
  };

  const submit = async () => {
    if (!token) return;
    setSend({ kind: "sending" });
    try {
      const { count } = await putScreens(appId, screens, token, links.current);
      setSend({ kind: "sent", count });
    } catch (e) {
      setSend({ kind: "error", text: e instanceof ApiError && e.status === 401 ? "토큰을 확인해 주세요" : "보내지 못했어요. 다시 눌러 주세요" });
    }
  };

  const panel = "mx-auto w-full max-w-md border-b-4 border-dashed border-slate-500 bg-slate-800 p-4 text-lg text-white";

  if (token === undefined) return null;

  if (!token) {
    return (
      <div data-guide-ui="" className={panel}>
        <p className="font-bold">관리자 화면에서 토큰을 먼저 넣어 주세요</p>
        <a href="/admin/metrics" className="underline">
          관리자 화면으로 가기
        </a>
      </div>
    );
  }

  return (
    <div data-guide-ui="" className={panel}>
      <p className="font-bold">수집 모드 · 앱을 끝까지 눌러 주세요</p>
      <p aria-live="polite">수집한 화면 {screens.length}개</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={screens.length === 0 || send.kind === "sending"}
          className="min-h-12 flex-1 rounded-lg bg-white font-bold text-slate-900 disabled:opacity-50"
        >
          보내기
        </button>
        <button type="button" onClick={restart} className="min-h-12 flex-1 rounded-lg border-2 border-white font-bold">
          다시 수집
        </button>
      </div>
      {send.kind === "sent" && <p className="mt-2 font-bold">{send.count}개 화면을 보냈어요</p>}
      {send.kind === "error" && <p className="mt-2 font-bold text-amber-300">{send.text}</p>}
    </div>
  );
}
