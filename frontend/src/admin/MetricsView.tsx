"use client";

import { useState } from "react";
import { fetchMetrics, type ScenarioMetrics, type StepMetric } from "@/lib/adminApi";
import { AdminGate } from "./AdminGate";

const SCENARIO_ID = "send-allowance";
const APP_ID = "practice-bank";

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

export function MetricsView() {
  const [metrics, setMetrics] = useState<ScenarioMetrics | null>(null);

  const check = async (token: string) => {
    setMetrics(await fetchMetrics(SCENARIO_ID, APP_ID, token));
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 text-stone-900">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">연습 지표 · 용돈 보내기</h1>
        <p className="text-stone-600">연습은행(practice-bank) · 익명 측정 데이터</p>
      </header>

      <AdminGate check={check} failedText="지표를 불러오지 못했어요. 백엔드가 켜져 있는지 확인해주세요.">
        {(_token, reload) =>
          metrics && (
            <>
              <button
                type="button"
                onClick={reload}
                className="min-h-11 self-start rounded-lg border-2 border-stone-300 px-5 font-bold"
              >
                새로고침
              </button>
              <Report metrics={metrics} />
            </>
          )
        }
      </AdminGate>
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
