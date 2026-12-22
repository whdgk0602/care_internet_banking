import type { Metadata } from "next";
import { WakeBackend } from "@/components/WakeBackend";
import { InviteForm } from "./InviteForm";

export const metadata: Metadata = { title: "연습 링크 만들기" };

export default function InvitePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-stone-50 p-6">
      <WakeBackend />
      <h1 className="text-[26px] font-bold leading-snug text-stone-900">할머니·할아버지께 보낼 연습 링크</h1>
      <p className="text-lg leading-relaxed text-stone-700">
        링크를 열면 가짜 돈으로 &apos;손주에게 용돈 보내기&apos;를 따라 해볼 수 있어요. 진짜 돈이나 개인정보는 전혀 쓰지 않아요.
      </p>
      <InviteForm />
    </main>
  );
}
