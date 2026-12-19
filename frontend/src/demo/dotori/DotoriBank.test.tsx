import { render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import scenarioJson from "../../../../backend/src/main/resources/scenarios/send-allowance.json";
import { GuideProvider } from "@/guide/GuideProvider";
import { createGuideMachine } from "@/guide/guideMachine";
import { takeSnapshot } from "@/guide/locator";
import { resolveSteps } from "@/guide/resolveSteps";
import type { AppMapping, GuideEventType, MappingStep, Scenario } from "@/guide/types";
import { DotoriBank } from "./DotoriBank";

async function press(user: UserEvent, digits: string) {
  for (const d of digits) await user.click(screen.getByRole("button", { name: d }));
}

/** Walks the whole transfer by hand, calling onScreen on each of the eight screens. */
async function walk(user: UserEvent, onScreen: (name: string) => void) {
  await screen.findByRole("button", { name: "시작하기" });
  onScreen("intro");
  await user.click(screen.getByRole("button", { name: "시작하기" }));
  onScreen("login");
  await press(user, "1234");
  await screen.findByRole("button", { name: "이체" });
  onScreen("home");
  await user.click(screen.getByRole("button", { name: "이체" }));
  onScreen("amount");
  await press(user, "50000");
  await user.click(screen.getByRole("button", { name: "다음" }));
  onScreen("recipient");
  await user.click(screen.getByRole("button", { name: "새싹은행" }));
  await press(user, "32101234567");
  await user.click(screen.getByRole("button", { name: "다음" }));
  onScreen("confirm");
  await user.click(screen.getByRole("button", { name: "보내기" }));
  onScreen("pin");
  await press(user, "5678");
  await screen.findByRole("button", { name: "확인" });
  onScreen("done");
  await user.click(screen.getByRole("button", { name: "확인" }));
}

// What a person (or the AI later) would write for this app: role and name only, no guide ids.
// Amount comes first; on the recipient screen the bank is chosen before the account, so the
// account step owns the screen's "다음" (a tap step cannot carry a submit button).
const HAND_MAPPING: MappingStep[] = [
  { intentKey: "id-check-info", screen: "intro", elementKey: "@button:시작하기" },
  { intentKey: "login", screen: "login", elementKey: "@field:간편비밀번호" },
  { intentKey: "open-transfer", screen: "home", elementKey: "@button:이체" },
  { intentKey: "enter-amount", screen: "amount", elementKey: "@field:보낼 금액", submitElementKey: "@button:다음" },
  { intentKey: "select-bank", screen: "recipient", elementKey: "@button:새싹은행" },
  { intentKey: "enter-account", screen: "recipient", elementKey: "@field:받는 분 계좌번호", submitElementKey: "@button:다음" },
  { intentKey: "confirm", screen: "confirm", elementKey: "@button:보내기" },
  { intentKey: "enter-pin", screen: "pin", elementKey: "@field:이체 비밀번호" },
  { intentKey: "check-done", screen: "done", elementKey: "@button:확인" },
];

describe("DotoriBank", () => {
  it("goes from the intro to the done screen and finishes once", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<DotoriBank recipientName="손주" onFinish={onFinish} />);

    await walk(user, () => {});

    expect(onFinish).toHaveBeenCalledTimes(1);
  }, 15000);

  it("has no guide keys and no repeated refs on any screen", async () => {
    const user = userEvent.setup();
    render(<DotoriBank recipientName="손주" onFinish={() => {}} />);
    const seen: string[] = [];

    await walk(user, (name) => {
      seen.push(name);
      expect(document.querySelectorAll("[data-guide-key]"), name).toHaveLength(0);
      const refs = takeSnapshot().elements.map((e) => e.ref);
      expect(new Set(refs).size, `${name}: ${refs.join(", ")}`).toBe(refs.length);
    });

    expect(seen).toEqual(["intro", "login", "home", "amount", "recipient", "confirm", "pin", "done"]);
  }, 15000);

  it("is guided through all nine steps by semantic refs alone, with no wrong taps", async () => {
    const user = userEvent.setup();
    const steps = resolveSteps(scenarioJson as Scenario, {
      id: 1,
      appId: "dotori-bank",
      scenarioId: "send-allowance",
      source: "MANUAL",
      steps: HAND_MAPPING,
    } satisfies AppMapping);
    const events: { type: GuideEventType; intentKey?: string }[] = [];
    const machine = createGuideMachine({ steps, mode: "guide", emit: (type, extra) => events.push({ type, ...extra }) });
    render(
      <GuideProvider machine={machine}>
        <DotoriBank recipientName="손주" onFinish={() => {}} />
      </GuideProvider>,
    );

    await walk(user, () => {});

    await waitFor(() => expect(machine.state().completed).toBe(true));
    expect(events.filter((e) => e.type === "wrong_tap")).toEqual([]);
    expect(events.filter((e) => e.type === "step_completed").map((e) => e.intentKey)).toEqual(
      HAND_MAPPING.map((s) => s.intentKey),
    );
  }, 20000);
});
