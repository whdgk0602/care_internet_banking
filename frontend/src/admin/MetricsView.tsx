"use client";

import { useEffect, useState } from "react";
import { ADMIN_TOKEN_KEY, fetchMetrics, type ScenarioMetrics, type StepMetric } from "@/lib/adminApi";
import { ApiError } from "@/lib/api";

const SCENARIO_ID = "send-allowance";
const APP_ID = "practice-bank";
const TOKEN_KEY = ADMIN_TOKEN_KEY;

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; metrics: ScenarioMetrics }
  | { kind: "unauthorized" }
  | { kind: "failed" };

/** Share of people who started a step but did not finish it. null when nobody reached it. */
export function dropOff(step: StepMetric): number | null {
  return step.started === 0 ? null : 1 - step.completed / step.started;
}

const percent = (rate: number | null) => (rate === null ? "-" : `${Math.round(rate * 100)}%`);

/** Index of the step with the highest drop-off, or -1 when nobody dropped off anywhere. */
function worstStep(steps: StepMetric[]): number {
  let worst = -1;
  let worstRate = 0;
  steps.forEach((s, i) => {
    const rate = dropOff(s);
    if (rate !== null && rate > worstRate) {
      worst = i;
      worstRate = rate;
    }
  });
  return worst;
}

/** Fetches with this token and says what to show. Remembers a working token, forgets a rejected one. */
async function resolveStatus(token: string): Promise<Status> {
  try {
    const metrics = await fetchMetrics(SCENARIO_ID, APP_ID, token);
    sessionStorage.setItem(TOKEN_KEY, token);
    return { kind: "ready", metrics };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      return { kind: "unauthorized" };
    }
    return { kind: "failed" };
  }
}

export function MetricsView() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const load = (value: string) => {
    setStatus({ kind: "loading" });
    void resolveStatus(value).then(setStatus);
  };

  // The token lives only for this browser tab session; reopen the tab and it is gone.
  useEffect(() => {
    const saved = sessionStorage.getItem(TOKEN_KEY);
    if (!saved) return;
    let cancelled = false;
    void resolveStatus(saved).then((next) => {
      if (!cancelled) setStatus(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 text-stone-900">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">연습 지표 · 용돈 보내기</h1>
        <p className="text-stone-600">연습은행(practice-bank) · 익명 측정 데이터</p>
      </header>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (token.trim()) load(token.trim());
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-bold">
          관리 토큰
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            autoComplete="off"
            className="min-h-11 rounded-lg border-2 border-stone-300 bg-white px-3 text-base font-normal"
          />
        </label>
        <button type="submit" className="min-h-11 rounded-lg bg-stone-900 px-5 font-bold text-white">
          보기
        </button>
        {status.kind === "ready" && (
          <button
            type="button"
            onClick={() => load(sessionStorage.getItem(TOKEN_KEY) ?? token)}
            className="min-h-11 rounded-lg border-2 border-stone-300 px-5 font-bold"
          >
            새로고침
          </button>
        )}
      </form>

      {status.kind === "loading" && <p role="status">불러오는 중…</p>}
      {status.kind === "unauthorized" && (
        <p role="alert" className="font-bold text-red-700">
          토큰을 확인해주세요
        </p>
      )}
      {status.kind === "failed" && (
        <p role="alert" className="font-bold text-red-700">
          지표를 불러오지 못했어요. 백엔드가 켜져 있는지 확인해주세요.
        </p>
      )}
      {status.kind === "ready" && <Report metrics={status.metrics} />}
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1 rounded-xl border border-stone-200 bg-white p-4">
      <p className="text-sm text-stone-600">{label}</p>
      <p className="text-3xl font-bold tabular-nums">{value}</p>
      {note && <p className="text-xs text-stone-500">{note}</p>}
    </div>
  );
}

function Report({ metrics }: { metrics: ScenarioMetrics }) {
  const worst = worstStep(metrics.steps);
  const answers = [
    { label: "예", value: metrics.answers.yes },
    { label: "아직은", value: metrics.answers.not_yet },
    { label: "모르겠어요", value: metrics.answers.unsure },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="시도" value={metrics.runs} note="회차(run) 수" />
        <Tile label="가이드 완료" value={metrics.guideCompleted} />
        <Tile label="혼자 완료 (도움 없이)" value={metrics.soloCompletedWithoutHelp} />
        <Tile label="혼자 완료 (도움 받고)" value={metrics.soloCompletedWithHelp} />
      </div>

      <section aria-label="단계별" className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">단계별</h2>
        <p className="text-sm text-stone-600">이탈률 = 1 − 완료 ÷ 시작. 시작한 사람이 없으면 -.</p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-stone-300 text-sm text-stone-600">
                <th className="py-2 pr-3 font-bold">단계</th>
                <th className="py-2 pr-3 text-right font-bold">시작</th>
                <th className="py-2 pr-3 text-right font-bold">완료</th>
                <th className="py-2 pr-3 text-right font-bold">이탈률</th>
                <th className="py-2 text-right font-bold">잘못 누름</th>
              </tr>
            </thead>
            <tbody>
              {metrics.steps.map((step, i) => (
                <tr key={step.intentKey} className={`border-b border-stone-200 ${i === worst ? "bg-amber-50" : ""}`}>
                  <td className="py-2 pr-3 font-mono text-sm">
                    {step.intentKey}
                    {i === worst && (
                      <span className="ml-2 rounded-full border border-amber-700 px-2 py-0.5 font-sans text-xs font-bold text-amber-900">
                        가장 많이 멈춤
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{step.started}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{step.completed}</td>
                  <td className={`py-2 pr-3 text-right tabular-nums ${i === worst ? "font-bold" : ""}`}>
                    {percent(dropOff(step))}
                  </td>
                  <td className="py-2 text-right tabular-nums">{step.wrongTaps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="진짜 앱에서도 해보시겠어요?" className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">진짜 앱에서도 해보시겠어요?</h2>
        <dl className="grid grid-cols-3 gap-3">
          {answers.map((a) => (
            <div key={a.label} className="rounded-xl border border-stone-200 bg-white p-4">
              <dt className="text-sm text-stone-600">{a.label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{a.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
