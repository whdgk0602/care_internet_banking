import type { ReactNode } from "react";
import { PracticeBank } from "@/practice/PracticeBank";
import { BadaBank } from "./bada/BadaBank";
import { DotoriBank } from "./dotori/DotoriBank";
import { NeulbomBank } from "./neulbom/NeulbomBank";

export type DemoAppId = "practice-bank" | "dotori-bank" | "bada-bank" | "neulbom-bank";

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
  // The menu-finding app (plan 4): listed so its screens can be captured; it has no transfer flow.
  "neulbom-bank": {
    name: "늘봄뱅크 (가상)",
    render: () => <NeulbomBank />,
  },
};

/** Apps that run the transfer scenario: the side-by-side demo and the transfer mapping review. */
export const TRANSFER_APP_IDS: DemoAppId[] = ["practice-bank", "dotori-bank", "bada-bank"];

export function isDemoAppId(x: string): x is DemoAppId {
  return Object.hasOwn(DEMO_APPS, x);
}
