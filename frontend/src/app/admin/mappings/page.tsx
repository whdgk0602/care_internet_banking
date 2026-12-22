import type { Metadata } from "next";
import { BackendGate } from "@/components/BackendGate";
import { MappingReview } from "@/admin/MappingReview";

export const metadata: Metadata = {
  title: "AI 연결표 검토",
  robots: { index: false, follow: false },
};

export default function MappingsPage() {
  return (
    <main className="min-h-dvh w-full bg-stone-50">
      <BackendGate>
        <MappingReview />
      </BackendGate>
    </main>
  );
}
