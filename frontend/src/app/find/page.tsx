"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DestinationPicker } from "@/nav/DestinationPicker";
import { FreshOnNavigate } from "@/nav/FreshOnNavigate";

/** Menu finding, step 1: what the person wants to do. Step 2 is /find/{destination}. */
export default function FindPage() {
  const router = useRouter();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-stone-50 p-6">
      <Link href="/" className="text-xl font-bold text-violet-800">
        ← 처음으로
      </Link>
      <FreshOnNavigate>
        <DestinationPicker onPick={(key, method) => router.push(`/find/${key}?by=${method}`)} />
      </FreshOnNavigate>
    </main>
  );
}
