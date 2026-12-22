"use client";

import { useEffect, useState } from "react";
import { PracticeBanner } from "@/practice/screens/PracticeBanner";
import { ConfirmScreen, DoneScreen, HomeScreen, IntroScreen, LoginScreen, PinScreen, SendScreen } from "./screens";
import { page } from "./ui";

type Screen = "intro" | "login" | "home" | "send" | "confirm" | "pin" | "done";

/**
 * 바다은행 (가상): the app the AI never sees before the final run. Bank, account and amount
 * share one screen behind a single "다음", and there are no guide ids at all.
 */
export function BadaBank({ recipientName, onFinish }: { recipientName: string; onFinish: () => void }) {
  const [screen, setScreen] = useState<Screen>("intro");

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  return (
    <div className={page}>
      <PracticeBanner />
      <p className="bg-teal-700 px-5 py-3 text-xl font-bold text-white">바다은행 (가상)</p>
      <main className="p-5">
        {screen === "intro" && <IntroScreen onNext={() => setScreen("login")} />}
        {screen === "login" && <LoginScreen onSuccess={() => setScreen("home")} />}
        {screen === "home" && <HomeScreen onSend={() => setScreen("send")} />}
        {screen === "send" && <SendScreen recipientName={recipientName} onNext={() => setScreen("confirm")} />}
        {screen === "confirm" && <ConfirmScreen recipientName={recipientName} onSend={() => setScreen("pin")} />}
        {screen === "pin" && <PinScreen onSuccess={() => setScreen("done")} />}
        {screen === "done" && <DoneScreen recipientName={recipientName} onFinish={onFinish} />}
      </main>
    </div>
  );
}
