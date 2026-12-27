"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  approveNavMapping,
  fetchCapture,
  fetchNavDrafts,
  generateNavMapping,
  type NavMappingResult,
  type NavMappingSummary,
} from "@/lib/adminApi";
import { ApiError } from "@/lib/api";
import { DESTINATIONS } from "@/nav/destinations";
import { nameOf } from "@/nav/clues";
import type { NavRoute } from "@/nav/types";

const APP_ID = "neulbom-bank";
const APP_NAME = "늘봄뱅크 (가상)";
/** Below this the reviewer is asked to look twice at the AI's pick. */
const LOW_CONFIDENCE = 0.7;

type Capture = { screens: number; links: number } | "failed" | null;
type Generation =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "done"; result: NavMappingResult }
  | { kind: "error"; message: string };

function generationError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 503) return "지금은 AI를 쓸 수 없어요";
    if (e.status === 409) return "화면을 먼저 수집해 주세요";
    if (e.status === 401) return "토큰을 확인해주세요";
  }
  return "만들지 못했어요. 다시 눌러 주세요";
}

const labelOf = (key: string) => DESTINATIONS.find((d) => d.key === key)?.label ?? key;
const percent = (x: number) => `${Math.round(x * 100)}%`;
/** "홈 › 전체메뉴 › 입출금내역": the screens passed on the way, then the destination screen. */
const pathOf = (route: NavRoute) => [...route.steps.map((s) => s.screen), route.targetScreen].join(" › ");

/**
 * Owner tab for menu-finding routes: the AI picks each destination's screen, the server builds the
 * routes on the captured map, and a person approves a draft. Drafts stay listed until approved, so a
 * reload loses nothing.
 */
export function RouteReview({ token }: { token: string }) {
  const [capture, setCapture] = useState<Capture>(null);
  const [drafts, setDrafts] = useState<NavMappingSummary[] | null>(null);
  const [generation, setGeneration] = useState<Generation>({ kind: "idle" });
  const [approved, setApproved] = useState<number | null>(null);
  const [approving, setApproving] = useState<number | null>(null);
  const [approveFailed, setApproveFailed] = useState(false);
  const draftRequest = useRef(0);

  const loadDrafts = useCallback(() => {
    const request = ++draftRequest.current;
    fetchNavDrafts(APP_ID, token).then(
      (list) => request === draftRequest.current && setDrafts(list),
      () => request === draftRequest.current && setDrafts([]),
    );
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    fetchCapture(APP_ID, token).then(
      (c) => !cancelled && setCapture({ screens: c.screens.length, links: c.transitions.length }),
      () => !cancelled && setCapture("failed"),
    );
    loadDrafts();
    return () => {
      cancelled = true;
    };
  }, [token, loadDrafts]);

  const generate = () => {
    setGeneration({ kind: "working" });
    setApproved(null);
    generateNavMapping(APP_ID, token).then(
      (result) => {
        setGeneration({ kind: "done", result });
        if (result.id !== null) loadDrafts();
      },
      (e: unknown) => setGeneration({ kind: "error", message: generationError(e) }),
    );
  };

  const approve = (id: number) => {
    setApproving(id);
    setApproveFailed(false);
    approveNavMapping(id, token).then(
      () => {
        setApproving(null);
        setApproved(id);
        loadDrafts();
      },
      () => {
        setApproving(null);
        setApproveFailed(true);
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="앱 고르기" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed="true" className="min-h-11 rounded-lg border-2 border-stone-900 bg-stone-900 px-4 font-bold text-white">
          {APP_NAME}
        </button>
      </div>

      {capture === "failed" && (
        <p role="alert" className="font-bold text-red-700">
          수집한 화면을 불러오지 못했어요
        </p>
      )}
      {capture !== null && capture !== "failed" && capture.screens === 0 && (
        <p>
          수집한 화면이 없어요.{" "}
          <Link href={`/demo/${APP_ID}?capture=1`} className="font-bold underline">
            화면 수집하러 가기
          </Link>
        </p>
      )}
      {capture !== null && capture !== "failed" && capture.screens > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <p>
            수집한 화면 {capture.screens}개 · 연결 {capture.links}개
          </p>
          <button
            type="button"
            onClick={generate}
            disabled={generation.kind === "working"}
            className="min-h-11 rounded-lg bg-emerald-700 px-5 font-bold text-white disabled:opacity-60"
          >
            AI 경로 만들기
          </button>
        </div>
      )}

      {generation.kind === "working" && <p role="status">AI가 화면 목록을 읽는 중이에요… (몇십 초 걸릴 수 있어요)</p>}
      {generation.kind === "error" && (
        <p role="alert" className="font-bold text-red-700">
          {generation.message}
        </p>
      )}
      {generation.kind === "done" && (
        <section aria-label="AI 경로 결과" className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">AI 경로 결과</h2>
          <p className="text-sm text-stone-700">
            AI 호출 {generation.result.aiCalls} · 캐시 {generation.result.cacheHits}
          </p>
          {generation.result.missing.length > 0 ? (
            <div role="alert" className="rounded-lg border-2 border-red-300 bg-red-50 p-3">
              <p className="font-bold text-red-800">빠진 목적지가 있어서 초안을 만들지 않았어요.</p>
              <ul className="list-disc pl-5 text-sm">
                {generation.result.missing.map((m) => (
                  <li key={m.destination}>
                    {labelOf(m.destination)}: {m.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="font-bold text-emerald-800">#{generation.result.id} 초안을 만들었어요. 아래 목록에서 읽어 보고 승인해 주세요.</p>
          )}
          <RouteTable routes={generation.result.routes} />
        </section>
      )}

      {approved !== null && (
        <p role="status" className="font-bold text-emerald-800">
          #{approved} 초안을 승인했어요. 이제 /find에서 이 경로로 안내해요.
        </p>
      )}
      {approveFailed && (
        <p role="alert" className="font-bold text-red-700">
          승인하지 못했어요. 다시 눌러 주세요
        </p>
      )}

      <section aria-label="승인 전 초안" className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">승인 전 초안</h2>
        {drafts !== null && drafts.length === 0 && <p className="text-stone-600">승인을 기다리는 초안이 없어요.</p>}
        {drafts?.map((d) => (
          <section key={d.id} aria-label={`초안 #${d.id}`} className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4">
            <h3 className="font-bold">
              초안 #{d.id} · {new Date(d.createdAt).toLocaleString("ko-KR")}
            </h3>
            <RouteTable routes={d.routes} />
            <button
              type="button"
              onClick={() => approve(d.id)}
              disabled={approving !== null}
              className="min-h-11 self-start rounded-lg bg-stone-900 px-5 font-bold text-white disabled:opacity-60"
            >
              승인하기
            </button>
          </section>
        ))}
      </section>
    </div>
  );
}

function RouteTable({ routes }: { routes: NavRoute[] }) {
  if (routes.length === 0) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b-2 border-stone-300 text-stone-600">
            <th className="py-2 pr-3 font-bold">목적지</th>
            <th className="py-2 pr-3 font-bold">목적지 화면</th>
            <th className="py-2 pr-3 font-bold">경로</th>
            <th className="py-2 pr-3 font-bold">누를 것</th>
            <th className="py-2 pr-3 text-right font-bold">확신도</th>
            <th className="py-2 font-bold">이유</th>
          </tr>
        </thead>
        <tbody>
          {routes.map((r) => {
            const low = r.confidence !== undefined && r.confidence < LOW_CONFIDENCE;
            return (
              <tr key={r.destination} className={`border-b border-stone-200 align-top ${low ? "bg-amber-50" : ""}`}>
                <td className="py-2 pr-3 font-bold">{labelOf(r.destination)}</td>
                <td className="py-2 pr-3">{r.targetScreen}</td>
                <td className="py-2 pr-3">{pathOf(r)}</td>
                <td className="py-2 pr-3">{r.steps.map((s) => `'${nameOf(s.elementRef)}'`).join(" → ")}</td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  {r.confidence === undefined ? "-" : percent(r.confidence)}
                  {low && (
                    <span className="ml-1 inline-block whitespace-nowrap rounded-full border border-amber-700 px-2 py-0.5 text-xs font-bold text-amber-900">
                      확신 낮음
                    </span>
                  )}
                </td>
                <td className="py-2">{r.reason ?? ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
