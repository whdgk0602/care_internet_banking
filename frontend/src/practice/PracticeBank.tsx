"use client";

import { useEffect, useState } from "react";
import { AmountScreen } from "./screens/AmountScreen";
import { ConfirmScreen } from "./screens/ConfirmScreen";
import { DoneScreen } from "./screens/DoneScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { IntroScreen } from "./screens/IntroScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { PinScreen } from "./screens/PinScreen";
import { PracticeBanner } from "./screens/PracticeBanner";
import { RecipientScreen } from "./screens/RecipientScreen";

type Screen = "intro" | "login" | "home" | "recipient" | "amount" | "confirm" | "pin" | "done";

/**
 * A neutral practice bank. It knows nothing about the guide: it only labels its
 * elements with data-guide-key, exactly like a real bank app embedding the module would.
 */
export function PracticeBank({ recipientName, onFinish }: { recipientName: string; onFinish: () => void }) {
  const [screen, setScreen] = useState<Screen>("intro");

  // A new screen starts at the top, like a real app; otherwise its title can be scrolled out of view.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-md bg-stone-50 pb-32">
      <PracticeBanner />
      <main className="p-5">
        {screen === "intro" && <IntroScreen onNext={() => setScreen("login")} />}
        {screen === "login" && <LoginScreen onSuccess={() => setScreen("home")} />}
        {screen === "home" && <HomeScreen onSend={() => setScreen("recipient")} />}
        {screen === "recipient" && <RecipientScreen recipientName={recipientName} onNext={() => setScreen("amount")} />}
        {screen === "amount" && <AmountScreen recipientName={recipientName} onNext={() => setScreen("confirm")} />}
        {screen === "confirm" && <ConfirmScreen recipientName={recipientName} onSend={() => setScreen("pin")} />}
        {screen === "pin" && <PinScreen onSuccess={() => setScreen("done")} />}
        {screen === "done" && <DoneScreen recipientName={recipientName} onFinish={onFinish} />}
      </main>
    </div>
  );
}
