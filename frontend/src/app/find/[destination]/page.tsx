import type { Metadata } from "next";
import { BackendGate } from "@/components/BackendGate";
import { FindRoute } from "@/nav/FindRoute";

export const metadata: Metadata = {
  title: "은행 연습장 · 메뉴 찾기",
  robots: { index: false },
};

export default async function FindDestinationPage({ params }: { params: Promise<{ destination: string }> }) {
  const { destination } = await params;
  return (
    <BackendGate>
      <FindRoute destination={destination} />
    </BackendGate>
  );
}
