import Link from "next/link";
import { WakeBackend } from "@/components/WakeBackend";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 bg-stone-50 p-6">
      <WakeBackend />
      <p className="text-lg font-bold text-violet-800">은행 연습장</p>
      <h1 className="text-[30px] font-bold leading-snug text-stone-900">
        은행 앱, 가짜 돈으로
        <br />
        먼저 연습해 보세요
      </h1>
      <p className="text-xl leading-relaxed text-stone-700">
        화면이 알려주는 대로 따라 누르면 돼요. 틀려도 괜찮아요. 진짜 돈이 아니에요.
      </p>
      <Link
        href="/practice"
        className="flex min-h-14 items-center justify-center rounded-2xl bg-violet-800 px-4 text-2xl font-bold text-white"
      >
        연습 시작하기
      </Link>
      <Link
        href="/find"
        className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-violet-800 bg-white px-4 text-2xl font-bold text-violet-800"
      >
        앱에서 메뉴 찾기 연습
      </Link>
      <Link
        href="/invite"
        className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-stone-400 bg-white px-4 text-xl font-bold text-stone-800"
      >
        손주용 링크 만들기
      </Link>
    </main>
  );
}
