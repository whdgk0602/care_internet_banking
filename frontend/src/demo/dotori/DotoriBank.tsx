"use client";

import { useEffect, useState } from "react";
import { PracticeBanner } from "@/practice/screens/PracticeBanner";
import {
  AmountScreen,
  ConfirmScreen,
  DoneScreen,
  HomeScreen,
  IntroScreen,
  LoginScreen,
  PinScreen,
  RecipientScreen,
} from "./screens";
import { page } from "./ui";

type Screen = "intro" | "login" | "home" | "amount" | "recipient" | "confirm" | "pin" | "done";

/**
 * 도토리뱅크 (가상): a second virtual bank with its own look and order (amount before
 * recipient, transfer from a bottom tab). It carries no guide ids at all, so only semantic
 * locators can guide it: the case an AI-made mapping has to handle.
 */
export function DotoriBank({ recipientName, onFinish }: { recipientName: string; onFinish: () => void }) {
  const [screen, setScreen] = useState<Screen>("intro");

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  return (
    <div className={page}>
      <PracticeBanner />
      <p className="bg-yellow-300 px-5 py-3 text-xl font-bold text-amber-950">도토리뱅크 (가상)</p>
      <main className="p-5">
        {screen === "intro" && <IntroScreen onNext={() => setScreen("login")} />}
        {screen === "login" && <LoginScreen onSuccess={() => setScreen("home")} />}
        {screen === "home" && <HomeScreen onTransfer={() => setScreen("amount")} />}
        {screen === "amount" && <AmountScreen recipientName={recipientName} onNext={() => setScreen("recipient")} />}
        {screen === "recipient" && <RecipientScreen recipientName={recipientName} onNext={() => setScreen("confirm")} />}
        {screen === "confirm" && <ConfirmScreen recipientName={recipientName} onSend={() => setScreen("pin")} />}
        {screen === "pin" && <PinScreen onSuccess={() => setScreen("done")} />}
        {screen === "done" && <DoneScreen recipientName={recipientName} onFinish={onFinish} />}
      </main>
    </div>
  );
}
