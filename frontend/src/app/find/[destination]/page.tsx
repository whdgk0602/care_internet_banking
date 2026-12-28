import type { Metadata } from "next";
import { Suspense } from "react";
import { BackendGate } from "@/components/BackendGate";
import { FindRoute } from "@/nav/FindRoute";
import { FreshOnNavigate } from "@/nav/FreshOnNavigate";

export const metadata: Metadata = {
  title: "은행 연습장 · 메뉴 찾기",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Props = { params: Promise<{ destination: string }>; searchParams: SearchParams };

/** Reads the route and query inside Suspense so the rest of the page can be prerendered. */
async function FindFromRequest({ params, searchParams }: Props) {
  const { destination } = await params;
  const by = (await searchParams).by;
  return (
    <FreshOnNavigate>
      <BackendGate>
        <FindRoute destination={destination} method={Array.isArray(by) ? by[0] : by} />
      </BackendGate>
    </FreshOnNavigate>
  );
}

export default function FindDestinationPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-dvh w-full max-w-md items-center bg-stone-50 p-6 text-[26px] font-bold text-stone-900">
          화면을 준비하고 있어요…
        </div>
      }
    >
      <FindFromRequest params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
