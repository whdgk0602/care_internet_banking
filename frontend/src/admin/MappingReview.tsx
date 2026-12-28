"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DEMO_APPS, DEMO_SCENARIO_ID, TRANSFER_APP_IDS, type DemoAppId } from "@/demo/demoApps";
import {
  approveMapping,
  fetchScreens,
  generateAiMapping,
  type AiMappingResult,
  type ScreenSummary,
} from "@/lib/adminApi";
import { ApiError, fetchScenario } from "@/lib/api";
import { AdminGate } from "./AdminGate";
import { RouteReview } from "./RouteReview";

const APP_IDS = TRANSFER_APP_IDS;

type Generation =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "done"; appId: DemoAppId; result: AiMappingResult }
  | { kind: "error"; message: string };

type Approval = "idle" | "working" | "done" | "failed";

function generationError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 503) return "지금은 AI를 쓸 수 없어요";
    if (e.status === 409) return "화면을 먼저 수집해 주세요";
    if (e.status === 401) return "토큰을 확인해주세요";
  }
  return "만들지 못했어요. 다시 눌러 주세요";
}

const percent = (x: number) => `${Math.round(x * 100)}%`;

/** Owner page: ask the AI for an app's mapping, read every step with its reason, then approve or not. */
export function MappingReview() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6 text-stone-900">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">AI 연결표 검토</h1>
        <p className="text-stone-600">수집한 화면으로 AI가 초안을 만들고, 사람이 읽어 본 뒤 승인해요.</p>
      </header>
      <AdminGate check={async (token) => void (await fetchScreens(APP_IDS[0], token))}>
        {(token) => <Tabs token={token} />}
      </AdminGate>
    </div>
  );
}

type Tab = "transfer" | "routes";

const TABS: { id: Tab; label: string }[] = [
  { id: "transfer", label: "이체 연결표" },
  { id: "routes", label: "경로 연결표" },
];

/** [이체 연결표 | 경로 연결표]: the transfer guide's element mapping, or menu finding's routes. */
function Tabs({ token }: { token: string }) {
  const [tab, setTab] = useState<Tab>("transfer");
  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="연결표 종류" className="flex gap-2 border-b-2 border-stone-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-11 px-4 font-bold ${tab === t.id ? "border-b-4 border-stone-900 text-stone-900" : "text-stone-500"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {tab === "transfer" ? <Review token={token} /> : <RouteReview token={token} />}
      </div>
    </div>
  );
}

function Review({ token }: { token: string }) {
  const [appId, setAppId] = useState<DemoAppId | null>(null);
  const [screens, setScreens] = useState<ScreenSummary[] | null>(null);
  const [screensFailed, setScreensFailed] = useState(false);
  const [guideTexts, setGuideTexts] = useState<Record<string, string>>({});
  const [generation, setGeneration] = useState<Generation>({ kind: "idle" });
  const [approval, setApproval] = useState<Approval>("idle");

  useEffect(() => {
    let cancelled = false;
    fetchScenario(DEMO_SCENARIO_ID).then(
      (scenario) => {
        if (cancelled) return;
        const texts: Record<string, string> = {};
        scenario.stages.flat().forEach((intent) => (texts[intent.key] = intent.guideText));
        setGuideTexts(texts);
      },
      () => {}, // the table falls back to intent keys
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // Each app pick or AI request gets a number; an answer that arrives after a newer pick is dropped,
  // so a slow draft for one app can never appear (and be approved) under another.
  const latest = useRef(0);

  const pick = (id: DemoAppId) => {
    const request = ++latest.current;
    setAppId(id);
    setScreens(null);
    setScreensFailed(false);
    setGeneration({ kind: "idle" });
    setApproval("idle");
    fetchScreens(id, token).then(
      (list) => request === latest.current && setScreens(list),
      () => request === latest.current && setScreensFailed(true),
    );
  };

  const generate = () => {
    if (!appId) return;
    const request = ++latest.current;
    const forApp = appId;
    setGeneration({ kind: "working" });
    setApproval("idle");
    generateAiMapping(forApp, DEMO_SCENARIO_ID, token).then(
      (result) => request === latest.current && setGeneration({ kind: "done", appId: forApp, result }),
      (e: unknown) => request === latest.current && setGeneration({ kind: "error", message: generationError(e) }),
    );
  };

  const approve = (id: number) => {
    setApproval("working");
    approveMapping(id, token).then(
      () => setApproval("done"),
      () => setApproval("failed"),
    );
  };

  const last = screens && screens.length > 0 ? screens[screens.length - 1] : null;

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="앱 고르기" className="flex flex-wrap gap-2">
        {APP_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={appId === id}
            onClick={() => pick(id)}
            className={`min-h-11 rounded-lg border-2 px-4 font-bold ${
              appId === id ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"
            }`}
          >
            {DEMO_APPS[id].name}
          </button>
        ))}
      </div>

      {appId && screensFailed && (
        <p role="alert" className="font-bold text-red-700">
          수집한 화면을 불러오지 못했어요
        </p>
      )}
      {appId && screens && screens.length === 0 && (
        <p>
          수집한 화면이 없어요.{" "}
          <Link href={`/demo/${appId}?capture=1`} className="font-bold underline">
            화면 수집하러 가기
          </Link>
        </p>
      )}
      {appId && last && screens && (
        <div className="flex flex-wrap items-center gap-3">
          <p>
            수집한 화면 {screens.length}개 (마지막 수집 {new Date(last.capturedAt).toLocaleString("ko-KR")})
          </p>
          <button
            type="button"
            onClick={generate}
            disabled={generation.kind === "working"}
            className="min-h-11 rounded-lg bg-emerald-700 px-5 font-bold text-white disabled:opacity-60"
          >
            AI 연결표 만들기
          </button>
        </div>
      )}

      {generation.kind === "working" && <p role="status">AI가 화면을 읽는 중이에요… (화면마다 몇 초씩 걸려요)</p>}
      {generation.kind === "error" && (
        <p role="alert" className="font-bold text-red-700">
          {generation.message}
        </p>
      )}
      {generation.kind === "done" && (
        <Result
          appName={DEMO_APPS[generation.appId].name}
          result={generation.result}
          guideTexts={guideTexts}
          approval={approval}
          onApprove={approve}
        />
      )}
    </div>
  );
}

function Badge({ children, tone }: { children: string; tone: "money" | "handoff" }) {
  const style = tone === "money" ? "border-amber-700 text-amber-900" : "border-red-700 text-red-800";
  return <span className={`mr-1 inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-bold ${style}`}>{children}</span>;
}

function Result({
  appName,
  result,
  guideTexts,
  approval,
  onApprove,
}: {
  appName: string;
  result: AiMappingResult;
  guideTexts: Record<string, string>;
  approval: Approval;
  onApprove: (id: number) => void;
}) {
  const { mappingId } = result;
  return (
    <section aria-label={`${appName} AI 연결표`} className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">{appName} · AI 연결표 초안</h2>
      <div className="flex flex-wrap gap-4 text-sm text-stone-700">
        <p>
          AI 호출 {result.aiCalls} · 캐시 {result.cacheHits}
        </p>
        {result.accuracy && (
          <p className="font-bold">
            {result.accuracy.total}개 중 {result.accuracy.correct}개 일치
          </p>
        )}
      </div>

      {result.errors.length > 0 && (
        <div role="alert" className="rounded-lg border-2 border-red-300 bg-red-50 p-3">
          <p className="font-bold text-red-800">빠지거나 맞지 않는 단계가 있어서 초안을 만들지 않았어요.</p>
          <ul className="list-disc pl-5 font-mono text-sm">
            {result.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b-2 border-stone-300 text-stone-600">
              <th className="py-2 pr-3 font-bold">순서</th>
              <th className="py-2 pr-3 font-bold">할 일</th>
              <th className="py-2 pr-3 font-bold">화면</th>
              <th className="py-2 pr-3 font-bold">요소</th>
              <th className="py-2 pr-3 text-right font-bold">확신도</th>
              <th className="py-2 pr-3 font-bold">표시</th>
              <th className="py-2 font-bold">이유</th>
            </tr>
          </thead>
          <tbody>
            {result.steps.map((step, i) => (
              <tr key={step.intentKey} className={`border-b border-stone-200 align-top ${step.handoff ? "bg-red-50" : ""}`}>
                <td className="py-2 pr-3 tabular-nums">{i + 1}</td>
                <td className="py-2 pr-3">{guideTexts[step.intentKey] ?? step.intentKey}</td>
                <td className="py-2 pr-3">{step.screen}</td>
                <td className="py-2 pr-3 font-mono">
                  {step.elementKey}
                  {step.submitElementKey && <span className="block text-stone-500">제출: {step.submitElementKey}</span>}
                </td>
                <td className="py-2 pr-3 text-right tabular-nums">{percent(step.confidence)}</td>
                <td className="py-2 pr-3">
                  {step.moneyCritical && <Badge tone="money">돈이 오가는 단계</Badge>}
                  {step.handoff && <Badge tone="handoff">확신 낮음 → 상담 안내</Badge>}
                </td>
                <td className="py-2">{step.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mappingId !== null && approval !== "done" && (
        <button
          type="button"
          onClick={() => onApprove(mappingId)}
          disabled={approval === "working"}
          className="min-h-11 self-start rounded-lg bg-stone-900 px-5 font-bold text-white disabled:opacity-60"
        >
          승인하기
        </button>
      )}
      {approval === "done" && (
        <p role="status" className="font-bold text-emerald-800">
          승인했어요. 이제 /demo에서 이 연결표로 안내해요.
        </p>
      )}
      {approval === "failed" && (
        <p role="alert" className="font-bold text-red-700">
          승인하지 못했어요. 다시 눌러 주세요
        </p>
      )}
    </section>
  );
}
