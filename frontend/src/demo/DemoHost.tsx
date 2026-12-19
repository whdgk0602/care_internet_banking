"use client";

import { useEffect, useState } from "react";
import { createGuideMachine, type GuideMachine } from "@/guide/guideMachine";
import { GuideProvider } from "@/guide/GuideProvider";
import { resolveSteps } from "@/guide/resolveSteps";
import { fetchMapping, fetchScenario } from "@/lib/api";
import { CaptureRecorder } from "./CaptureRecorder";
import { DEMO_APPS, DEMO_SCENARIO_ID, type DemoAppId } from "./demoApps";

type Load = { kind: "loading" } | { kind: "guided"; machine: GuideMachine } | { kind: "unguided" };

export const NOT_READY_TEXT = "아직 안내가 준비되지 않았어요";

/**
 * Shows one demo app, guided by its approved mapping when there is one.
 * - capture: the app with the capture panel above it and no guide, so its screens can be recorded.
 * - no approved mapping, or loading failed: the app still works, under a notice.
 * Demo runs send no measurement events: metrics are counted per app, and a demo run of the
 * practice bank would otherwise be counted as a senior's practice.
 */
export function DemoHost({ appId, capture }: { appId: DemoAppId; capture: boolean }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    if (capture) return;
    let cancelled = false;
    Promise.all([fetchScenario(DEMO_SCENARIO_ID), fetchMapping(appId, DEMO_SCENARIO_ID)])
      .then(([scenario, mapping]) => {
        if (cancelled) return;
        const machine = createGuideMachine({ steps: resolveSteps(scenario, mapping), mode: "guide", emit: () => {} });
        setLoad({ kind: "guided", machine });
      })
      .catch((e) => {
        if (cancelled) return;
        console.warn(`demo guide for ${appId} not loaded`, e);
        setLoad({ kind: "unguided" });
      });
    return () => {
      cancelled = true;
    };
  }, [appId, capture]);

  const app = DEMO_APPS[appId].render();

  if (capture) {
    return (
      <>
        <CaptureRecorder appId={appId} />
        {app}
      </>
    );
  }

  if (load.kind === "loading") {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md items-center bg-stone-50 p-6 text-[26px] font-bold text-stone-900">
        화면을 준비하고 있어요…
      </div>
    );
  }

  if (load.kind === "unguided") {
    return (
      <>
        <p role="status" className="mx-auto w-full max-w-md bg-amber-200 px-4 py-3 text-center text-xl font-bold text-stone-900">
          {NOT_READY_TEXT}
        </p>
        {app}
      </>
    );
  }

  return <GuideProvider machine={load.machine}>{app}</GuideProvider>;
}
