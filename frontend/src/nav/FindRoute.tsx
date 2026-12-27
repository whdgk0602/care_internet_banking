"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NeulbomBank } from "@/demo/neulbom/NeulbomBank";
import { fetchNavMapping } from "@/lib/api";
import { ArrivedCard } from "./ArrivedCard";
import { DESTINATIONS } from "./destinations";
import type { NavEmit } from "./navigatorMachine";
import { NavigatorProvider } from "./NavigatorProvider";
import type { NavRoute } from "./types";

export const FIND_APP_ID = "neulbom-bank";
export const NAV_NOT_READY_TEXT = "아직 길 안내가 준비되지 않았어요";

type Load = { kind: "loading" } | { kind: "ready"; route: NavRoute } | { kind: "notReady" };

/**
 * Menu finding, step 2: the busy practice app with the navigator leading to one destination along
 * the approved route. Without an approved route the app still opens, under a notice.
 */
export function FindRoute({ destination, emit }: { destination: string; emit?: NavEmit }) {
  const target = DESTINATIONS.find((d) => d.key === destination);
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [arrived, setArrived] = useState(false);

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
      <NavigatorProvider key={target.key} route={load.route} emit={emit} onArrive={() => setArrived(true)}>
        <NeulbomBank />
      </NavigatorProvider>
      {arrived && <ArrivedCard route={load.route} />}
    </>
  );
}
