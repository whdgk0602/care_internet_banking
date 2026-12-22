import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackendGate } from "@/components/BackendGate";
import { isDemoAppId, type DemoAppId } from "@/demo/demoApps";
import { DemoHost } from "@/demo/DemoHost";

export const metadata: Metadata = {
  title: "시연 · 가상 은행 앱",
  robots: { index: false },
};

type Props = {
  params: Promise<{ appId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * The app id is checked before streaming starts, so an unknown id answers a real 404 status
 * (inside Suspense it would render the 404 page with status 200). Waiting costs nothing: it
 * only reads the URL.
 */
export const instant = false;

/** Reads the query inside Suspense so the rest of the page can be prerendered. */
async function DemoFromQuery({ appId, searchParams }: { appId: DemoAppId; searchParams: Props["searchParams"] }) {
  const { capture } = await searchParams;
  return (
    <BackendGate>
      <DemoHost appId={appId} capture={(Array.isArray(capture) ? capture[0] : capture) === "1"} />
    </BackendGate>
  );
}

export default async function DemoAppPage({ params, searchParams }: Props) {
  const { appId } = await params;
  if (!isDemoAppId(appId)) notFound();
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-dvh w-full max-w-md items-center bg-stone-50 p-6 text-[26px] font-bold text-stone-900">
          화면을 준비하고 있어요…
        </div>
      }
    >
      <DemoFromQuery appId={appId} searchParams={searchParams} />
    </Suspense>
  );
}
