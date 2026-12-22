import type { Metadata } from "next";
import { BackendGate } from "@/components/BackendGate";
import { MetricsView } from "@/admin/MetricsView";

export const metadata: Metadata = {
  title: "연습 지표",
  robots: { index: false, follow: false },
};

export default function MetricsPage() {
  return (
    <main className="min-h-dvh w-full bg-stone-50">
      <BackendGate>
        <MetricsView />
      </BackendGate>
    </main>
  );
}
