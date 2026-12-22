"use client";

import { useEffect, useState } from "react";
import type { AppMapping } from "@/guide/types";
import { fetchMapping } from "@/lib/api";
import { DEMO_APPS, DEMO_SCENARIO_ID, type DemoAppId } from "./demoApps";

type Source = "수동" | "AI" | "없음";

const sourceOf = (mapping: AppMapping): Source => (mapping.source === "AI" ? "AI" : "수동");

/**
 * The three apps side by side, one scenario. Each app runs in its own iframe: the guide
 * listens to every click on its document, so two apps in one document would interfere.
 */
export function DemoGallery() {
  const ids = Object.keys(DEMO_APPS) as DemoAppId[];
  const [sources, setSources] = useState<Partial<Record<DemoAppId, Source>>>({});

  useEffect(() => {
    let cancelled = false;
    for (const id of ids) {
      fetchMapping(id, DEMO_SCENARIO_ID)
        .then(sourceOf, () => "없음" as const)
        .then((source) => {
          if (!cancelled) setSources((prev) => ({ ...prev, [id]: source }));
        });
    }
    return () => {
      cancelled = true;
    };
    // ids is a constant list of the demo apps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="min-h-dvh bg-slate-100 p-6">
      <h1 className="text-3xl font-bold text-slate-900">같은 할 일, 다른 은행 앱 세 개</h1>
      <p className="mt-2 text-lg text-slate-700">
        &lsquo;손주에게 용돈 보내기&rsquo; 하나의 시나리오를, 생김새와 순서가 다른 가상 은행 앱 세 개에서 안내합니다.
      </p>
      <div className="mt-6 flex gap-8 overflow-x-auto pb-4">
        {ids.map((id) => (
          <section key={id} aria-label={DEMO_APPS[id].name} className="flex shrink-0 flex-col gap-2">
            <h2 className="text-2xl font-bold text-slate-900">{DEMO_APPS[id].name}</h2>
            <p className="text-lg text-slate-700">연결표: {sources[id] ?? "확인 중"}</p>
            <iframe
              src={`/demo/${id}`}
              title={`${DEMO_APPS[id].name} 화면`}
              width={390}
              height={780}
              className="rounded-[2rem] border-8 border-slate-800 bg-white"
            />
          </section>
        ))}
      </div>
    </main>
  );
}
