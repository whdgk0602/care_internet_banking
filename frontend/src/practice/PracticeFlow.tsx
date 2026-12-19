"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createEventQueue, type EventQueue } from "@/guide/eventQueue";
import { createGuideMachine, type GuideMachine } from "@/guide/guideMachine";
import { GuideProvider } from "@/guide/GuideProvider";
import { resolveSteps, type ResolvedStep } from "@/guide/resolveSteps";
import type { GuideMode, IntentAnswer } from "@/guide/types";
import { fetchMapping, fetchScenario } from "@/lib/api";
import { parseInviteName } from "@/lib/inviteName";
import { getSessionId } from "@/lib/session";
import { PracticeBank } from "./PracticeBank";
import { primaryButton, secondaryButton, title } from "./screens/ui";

export const APP_ID = "practice-bank";
export const SCENARIO_ID = "send-allowance";

type Run = { runId: string; machine: GuideMachine; queue: EventQueue };

type Phase =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "running" }
  | { kind: "afterGuide" }
  | { kind: "question" }
  | { kind: "thanks" };

function startRun(steps: ResolvedStep[], mode: GuideMode): Run {
  const runId = crypto.randomUUID();
  // The machine reports its mode to the queue lazily, so a solo user who returns to the guide is recorded as such.
  let machine: GuideMachine | null = null;
  const queue = createEventQueue({
    sessionId: getSessionId(),
    runId,
    scenarioId: SCENARIO_ID,
    appId: APP_ID,
    getMode: () => machine?.state().mode ?? mode,
  });
  machine = createGuideMachine({ steps, mode, emit: (type, extra) => queue.push(type, extra) });
  return { runId, machine, queue };
}

const ANSWERS: { answer: IntentAnswer; label: string }[] = [
  { answer: "yes", label: "예" },
  { answer: "not_yet", label: "아직은" },
  { answer: "unsure", label: "모르겠어요" },
];

/**
 * The whole practice: load → guided run → solo run → "진짜 앱에서도 해보시겠어요?" → thanks.
 * Progress is not saved: a reload starts over, which is simpler and safer for a practice.
 */
export function PracticeFlow({ name, guideOff }: { name: string | null; guideOff: boolean }) {
  const recipientName = parseInviteName(name);
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const stepsRef = useRef<ResolvedStep[] | null>(null);
  const runRef = useRef<Run | null>(null);

  const begin = useCallback((mode: GuideMode) => {
    const steps = stepsRef.current;
    if (!steps) return;
    const next = startRun(steps, mode);
    runRef.current = next;
    setRun(next);
    setPhase({ kind: "running" });
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchScenario(SCENARIO_ID), fetchMapping(APP_ID, SCENARIO_ID)])
      .then(([scenario, mapping]) => {
        if (cancelled) return;
        stepsRef.current = resolveSteps(scenario, mapping);
        begin(guideOff ? "solo" : "guide");
      })
      .catch((e) => {
        if (cancelled) return;
        console.warn("practice load failed", e);
        setPhase({ kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, guideOff, begin]);

  // Leaving mid-run (closing the tab, or navigating away inside the app): record where
  // they stopped and send what is left. Runs at most once per run.
  useEffect(() => {
    const exited = new WeakSet<Run>();
    const onLeave = () => {
      const current = runRef.current;
      if (!current || exited.has(current)) return;
      exited.add(current);
      const s = current.machine.state();
      if (!s.completed) current.queue.push("abandoned", { intentKey: s.current?.intent.key });
      current.queue.flushOnExit();
    };
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      onLeave();
    };
  }, []);

  const finishRun = () => {
    if (!run) return;
    void run.queue.flush();
    setPhase({ kind: run.machine.state().mode === "guide" ? "afterGuide" : "question" });
  };

  const answer = (value: IntentAnswer) => {
    if (run) {
      run.queue.push("intent_answer", { answer: value });
      void run.queue.flush();
    }
    setPhase({ kind: "thanks" });
  };

  if (phase.kind === "loading") {
    return <CenterMessage><p className={title}>연습 화면을 준비하고 있어요…</p></CenterMessage>;
  }

  if (phase.kind === "error") {
    return (
      <CenterMessage>
        <p className={title}>잠시 후 다시 열어주세요</p>
        <button
          type="button"
          className={primaryButton}
          onClick={() => {
            setPhase({ kind: "loading" });
            setAttempt((a) => a + 1);
          }}
        >
          다시 시도
        </button>
      </CenterMessage>
    );
  }

  if (phase.kind === "running" && run) {
    return (
      <GuideProvider key={run.runId} machine={run.machine}>
        <PracticeBank key={run.runId} recipientName={recipientName} onFinish={finishRun} />
      </GuideProvider>
    );
  }

  if (phase.kind === "afterGuide") {
    return (
      <CenterMessage>
        <p className="text-2xl font-bold text-violet-800">잘하셨어요!</p>
        <p className={title}>이번엔 혼자 해볼까요?</p>
        <p className="text-xl text-stone-700">막히면 언제든 &apos;도와주세요&apos;를 누르면 돼요.</p>
        <button type="button" className={primaryButton} onClick={() => begin("solo")}>
          혼자 해보기
        </button>
        <button type="button" className={secondaryButton} onClick={() => begin("guide")}>
          한 번 더 따라 하기
        </button>
      </CenterMessage>
    );
  }

  if (phase.kind === "question") {
    return (
      <CenterMessage>
        <p className={title}>진짜 은행 앱에서도 해보시겠어요?</p>
        {ANSWERS.map(({ answer: value, label }) => (
          <button key={value} type="button" className={value === "yes" ? primaryButton : secondaryButton} onClick={() => answer(value)}>
            {label}
          </button>
        ))}
      </CenterMessage>
    );
  }

  return (
    <CenterMessage>
      <p className={title}>고맙습니다</p>
      <p className="text-xl leading-relaxed text-stone-700">
        {recipientName}님에게 용돈 보내기를 끝까지 해보셨어요. 언제든 다시 연습할 수 있어요.
      </p>
      <button type="button" className={secondaryButton} onClick={() => begin("guide")}>
        처음부터 다시 연습하기
      </button>
    </CenterMessage>
  );
}

function CenterMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 bg-stone-50 p-6">{children}</div>
  );
}
