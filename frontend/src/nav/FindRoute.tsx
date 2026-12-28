"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NeulbomBank } from "@/demo/neulbom/NeulbomBank";
import { createEventQueue } from "@/guide/eventQueue";
import { fetchNavMapping } from "@/lib/api";
import { getSessionId } from "@/lib/session";
import { ArrivedCard } from "./ArrivedCard";
import { DESTINATIONS } from "./destinations";
import type { PickMethod } from "./DestinationPicker";
import type { NavEmitType } from "./navigatorMachine";
import { NavigatorProvider } from "./NavigatorProvider";
import type { NavRoute } from "./types";

export const FIND_APP_ID = "neulbom-bank";
export const FIND_SCENARIO_ID = "find-menu";

const PICK_METHODS: PickMethod[] = ["button", "keyword", "ai"];
const DIGIT_RUN = /\d[\d,.\-]*\d[\d,.\-]*\d/g;

/** The server's rules for detail: a known pick method, a short screen title without digit runs, a tap count. */
function detailFor(type: NavEmitType, detail: string | undefined, method: PickMethod): string | undefined {
  if (type === "nav_started") return method;
  if (type === "nav_off_path") return (detail ?? "").replace(DIGIT_RUN, "#").slice(0, 40) || "?";
  if (type === "nav_arrived") return String(Math.min(999, Number(detail) || 0));
  return undefined;
}

/** One way-finding attempt's measurement: sent in batches, an unfinished attempt recorded as abandoned. */
function startRun(intentKey: string, method: PickMethod) {
  let started = false;
  let finished = false;
  const queue = createEventQueue({
    sessionId: getSessionId(),
    runId: crypto.randomUUID(),
    scenarioId: FIND_SCENARIO_ID,
    appId: FIND_APP_ID,
    getMode: () => "guide",
  });
  return {
    emit(type: NavEmitType, detail?: string) {
      if (type === "nav_started") started = true;
      queue.push(type, { intentKey, detail: detailFor(type, detail, method) });
      if (type === "nav_arrived") {
        finished = true;
        void queue.flush();
      }
    },
    leave() {
      if (started && !finished) {
        finished = true;
        queue.push("nav_abandoned", { intentKey });
      }
      queue.flushOnExit();
    },
  };
}
export const NAV_NOT_READY_TEXT = "아직 길 안내가 준비되지 않았어요";

type Load = { kind: "loading" } | { kind: "ready"; route: NavRoute } | { kind: "notReady" };

/**
 * Menu finding, step 2: the busy practice app with the navigator leading to one destination along
 * the approved route. Without an approved route the app still opens, under a notice.
 */
export function FindRoute({ destination, method }: { destination: string; method?: string }) {
  const target = DESTINATIONS.find((d) => d.key === destination);
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [arrived, setArrived] = useState(false);
  const [run] = useState(() => startRun(destination, PICK_METHODS.find((m) => m === method) ?? "button"));

  // Leaving before arrival (closing the tab or going elsewhere) records the attempt as abandoned.
  useEffect(() => {
    const leave = () => run.leave();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [run]);

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    fetchNavMapping(FIND_APP_ID)
      .then((mapping) => {
        if (cancelled) return;
        const route = mapping.routes.find((r) => r.destination === target.key);
        setLoad(route ? { kind: "ready", route } : { kind: "notReady" });
      })
      .catch((e) => {
        if (cancelled) return;
        console.warn("route mapping not loaded", e);
        setLoad({ kind: "notReady" });
      });
    return () => {
      cancelled = true;
    };
  }, [target]);

  if (!target) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 bg-stone-50 p-6">
        <p className="text-[26px] font-bold text-stone-900">모르는 메뉴예요.</p>
        <Link href="/find" className="flex min-h-14 items-center justify-center rounded-2xl bg-violet-800 text-2xl font-bold text-white">
          다시 고르기
        </Link>
      </main>
    );
  }

  if (load.kind === "loading") {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md items-center bg-stone-50 p-6 text-[26px] font-bold text-stone-900">
        화면을 준비하고 있어요…
      </div>
    );
  }

  const header = (
    <div data-guide-ui="" className="mx-auto flex w-full max-w-md items-center justify-between bg-violet-800 px-4 py-3 text-white">
      <p className="text-xl font-bold">
        {target.emoji} {target.label} 찾아가기
      </p>
      <Link href="/find" className="text-lg font-bold underline">
        그만하기
      </Link>
    </div>
  );

  if (load.kind === "notReady") {
    return (
      <>
        {header}
        <p data-guide-ui="" role="status" className="mx-auto w-full max-w-md bg-amber-200 px-4 py-3 text-center text-xl font-bold text-stone-900">
          {NAV_NOT_READY_TEXT}
        </p>
        <NeulbomBank />
      </>
    );
  }

  return (
    <>
      {header}
      <NavigatorProvider key={target.key} route={load.route} emit={run.emit} onArrive={() => setArrived(true)}>
        <NeulbomBank />
      </NavigatorProvider>
      {arrived && <ArrivedCard route={load.route} />}
    </>
  );
}
