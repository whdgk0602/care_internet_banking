import Link from "next/link";
import { nameOf, withCopula } from "./clues";
import type { NavRoute } from "./types";

/** Shown on arrival: where the person is, how to get here next time, and where to go now. */
export function ArrivedCard({ route }: { route: NavRoute }) {
  const way = route.steps.map((s) => `'${nameOf(s.elementRef)}'`).join(" → ");
  return (
    <div
      data-guide-ui=""
      role="status"
      className="fixed inset-x-0 bottom-0 z-[1002] mx-auto flex max-w-md flex-col gap-3 rounded-t-3xl border-t-4 border-violet-800 bg-white p-6 shadow-[0_-8px_24px_rgba(0,0,0,0.2)]"
    >
      <p className="text-[26px] font-bold leading-snug text-stone-900">찾았어요! 여기가 {withCopula(`${route.targetScreen} 화면`)}.</p>
      {way && <p className="text-xl leading-relaxed text-stone-700">다음엔 {way} 순서로 누르면 돼요.</p>}
      {route.destination === "transfer" && (
        <>
          <p className="text-xl leading-relaxed text-stone-700">이체 연습은 연습장에서 해 볼 수 있어요.</p>
          <Link href="/practice" className="flex min-h-14 items-center justify-center rounded-2xl bg-violet-800 text-2xl font-bold text-white">
            이체 연습하기
          </Link>
        </>
      )}
      <div className="flex gap-3">
        <Link
          href="/find"
          className="flex min-h-14 flex-1 items-center justify-center rounded-2xl border-2 border-violet-800 text-xl font-bold text-violet-800"
        >
          다른 것 찾아보기
        </Link>
        <Link href="/" className="flex min-h-14 flex-1 items-center justify-center rounded-2xl border-2 border-stone-400 text-xl font-bold text-stone-800">
          처음으로
        </Link>
      </div>
    </div>
  );
}
