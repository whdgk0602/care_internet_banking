import type { Metadata } from "next";
import { BackendGate } from "@/components/BackendGate";
import { DemoGallery } from "@/demo/DemoGallery";

export const metadata: Metadata = {
  title: "시연 · 세 은행 앱 나란히",
  robots: { index: false },
};

export default function DemoPage() {
  return (
    <BackendGate>
      <DemoGallery />
    </BackendGate>
  );
}
