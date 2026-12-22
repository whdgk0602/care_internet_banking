import type { Metadata } from "next";
import { Suspense } from "react";
import { BackendGate } from "@/components/BackendGate";
import { PracticeFlow } from "@/practice/PracticeFlow";

export const metadata: Metadata = {
  title: "은행 연습장 · 용돈 보내기",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** Reads the query inside Suspense so the rest of the page can be prerendered. */
async function PracticeFromQuery({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  return (
    <BackendGate>
      <PracticeFlow name={first(query.name)} guideOff={first(query.guide) === "off"} />
    </BackendGate>
  );
}

export default function PracticePage(props: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-dvh w-full max-w-md items-center bg-stone-50 p-6 text-[26px] font-bold text-stone-900">
          연습 화면을 준비하고 있어요…
        </div>
      }
    >
      <PracticeFromQuery searchParams={props.searchParams} />
    </Suspense>
  );
}
