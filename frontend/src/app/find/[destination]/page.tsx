import type { Metadata } from "next";
import { BackendGate } from "@/components/BackendGate";
import { FindRoute } from "@/nav/FindRoute";

export const metadata: Metadata = {
  title: "은행 연습장 · 메뉴 찾기",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function FindDestinationPage(props: {
  params: Promise<{ destination: string }>;
  searchParams: SearchParams;
}) {
  const { destination } = await props.params;
  const by = (await props.searchParams).by;
  return (
    <BackendGate>
      <FindRoute destination={destination} method={Array.isArray(by) ? by[0] : by} />
    </BackendGate>
  );
}
