"use client";

import { useEffect, useState, type ReactNode } from "react";
import { WAKING_NOTICE_AFTER_MS, waitForBackend } from "@/lib/backendWake";
import { body, primaryButton, title } from "@/practice/screens/ui";

type Phase = "checking" | "waking" | "failed" | "ready";

const box = "mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 bg-stone-50 p-6";

/**
 * Renders its children only once the backend answers /api/health. While a sleeping server
 * wakes (about a minute on the free plan) it says so, and after the deadline it offers a retry.
 */
export function BackendGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const notice = setTimeout(() => setPhase((p) => (p === "checking" ? "waking" : p)), WAKING_NOTICE_AFTER_MS);
    void waitForBackend({ signal: controller.signal }).then((ok) => {
      if (controller.signal.aborted) return;
      clearTimeout(notice);
      setPhase(ok ? "ready" : "failed");
    });
    return () => {
      controller.abort();
      clearTimeout(notice);
    };
  }, [attempt]);

  if (phase === "ready") return <>{children}</>;

  const failed = phase === "failed";
  // One status region for every waiting phase, so a screen reader hears the notice and the failure.
  return (
    <div className={box}>
      {!failed && <p className={title}>화면을 준비하고 있어요…</p>}
      <div role="status" className="flex flex-col gap-2">
        {phase === "waking" && (
          <>
            <p className={`${body} font-bold`}>서버를 깨우는 중이에요</p>
            <p className={body}>처음 여실 때는 1분쯤 걸릴 수 있어요. 창을 닫지 말고 기다려 주세요.</p>
          </>
        )}
        {failed && (
          <>
            <p className={title}>잠시 후 다시 열어주세요</p>
            <p className={body}>서버가 아직 깨어나는 중이에요. 다시 시도를 눌러 주세요.</p>
          </>
        )}
      </div>
      {failed && (
        <button
          type="button"
          className={primaryButton}
          onClick={() => {
            setPhase("checking");
            setAttempt((a) => a + 1);
          }}
        >
          다시 시도
        </button>
      )}
    </div>
  );
}
