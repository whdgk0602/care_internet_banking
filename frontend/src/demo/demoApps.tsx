import type { ReactNode } from "react";
import { PracticeBank } from "@/practice/PracticeBank";
import { BadaBank } from "./bada/BadaBank";
import { DotoriBank } from "./dotori/DotoriBank";

export type DemoAppId = "practice-bank" | "dotori-bank" | "bada-bank";

/** Every demo app runs the same scenario; the recipient is a fixed placeholder, never a real name. */
export const DEMO_SCENARIO_ID = "send-allowance";
const RECIPIENT = "손주";
const noop = () => {};

export const DEMO_APPS: Record<DemoAppId, { name: string; render: () => ReactNode }> = {
  "practice-bank": {
    name: "연습은행",
    render: () => <PracticeBank recipientName={RECIPIENT} onFinish={noop} />,
  },
  "dotori-bank": {
    name: "도토리뱅크 (가상)",
    render: () => <DotoriBank recipientName={RECIPIENT} onFinish={noop} />,
  },
  "bada-bank": {
    name: "바다은행 (가상)",
    render: () => <BadaBank recipientName={RECIPIENT} onFinish={noop} />,
  },
};

export function isDemoAppId(x: string): x is DemoAppId {
  return Object.hasOwn(DEMO_APPS, x);
}
