import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import scenarioJson from "../../../../backend/src/main/resources/scenarios/send-allowance.json";
import { GuideProvider } from "@/guide/GuideProvider";
import { createGuideMachine } from "@/guide/guideMachine";
import { takeSnapshot } from "@/guide/locator";
import { resolveSteps } from "@/guide/resolveSteps";
import type { AppMapping, GuideEventType, MappingStep, Scenario } from "@/guide/types";
import { BadaBank } from "./BadaBank";

/** Presses digits on one field's own number pad (the send screen has two). */
async function press(user: UserEvent, digits: string, field?: string) {
  const scope = field ? within(screen.getByRole("group", { name: field })) : screen;
  for (const d of digits) await user.click(scope.getByRole("button", { name: d }));
}

/** Walks the whole transfer by hand, calling onScreen on each of the seven screens. */
async function walk(user: UserEvent, onScreen: (name: string) => void) {
  await screen.findByRole("button", { name: "시작하기" });
  onScreen("intro");
  await user.click(screen.getByRole("button", { name: "시작하기" }));
  onScreen("login");
  await press(user, "1234");
  await screen.findByRole("button", { name: "돈 보내기" });
  onScreen("home");
  await user.click(screen.getByRole("button", { name: "돈 보내기" }));
  onScreen("send");
  await user.click(screen.getByRole("button", { name: "새싹은행" }));
  await press(user, "32101234567", "받는 분 계좌번호");
  await press(user, "50000", "보낼 금액");
  await user.click(screen.getByRole("button", { name: "다음" }));
  onScreen("confirm");
  await user.click(screen.getByRole("button", { name: "이대로 보내기" }));
  onScreen("pin");
  await press(user, "5678");
  await screen.findByRole("button", { name: "처음으로" });
  onScreen("done");
  await user.click(screen.getByRole("button", { name: "처음으로" }));
}

// Bank, account and amount share one screen with a single "다음": the account step has no
// submit (it completes when the number matches), the amount step owns "다음".
const HAND_MAPPING: MappingStep[] = [
  { intentKey: "id-check-info", screen: "intro", elementKey: "@button:시작하기" },
  { intentKey: "login", screen: "login", elementKey: "@field:간편비밀번호" },
  { intentKey: "open-transfer", screen: "home", elementKey: "@button:돈 보내기" },
  { intentKey: "select-bank", screen: "send", elementKey: "@button:새싹은행" },
  { intentKey: "enter-account", screen: "send", elementKey: "@field:받는 분 계좌번호" },
  { intentKey: "enter-amount", screen: "send", elementKey: "@field:보낼 금액", submitElementKey: "@button:다음" },
  { intentKey: "confirm", screen: "confirm", elementKey: "@button:이대로 보내기" },
  { intentKey: "enter-pin", screen: "pin", elementKey: "@field:이체 비밀번호" },
  { intentKey: "check-done", screen: "done", elementKey: "@button:처음으로" },
];

describe("BadaBank", () => {
  it("goes from the intro to the done screen and finishes once", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<BadaBank recipientName="손주" onFinish={onFinish} />);

    await walk(user, () => {});

    expect(onFinish).toHaveBeenCalledTimes(1);
  }, 15000);

  it("has no guide keys and no repeated refs on any screen", async () => {
    const user = userEvent.setup();
    render(<BadaBank recipientName="손주" onFinish={() => {}} />);
    const seen: string[] = [];

    await walk(user, (name) => {
      seen.push(name);
      expect(document.querySelectorAll("[data-guide-key]"), name).toHaveLength(0);
      const refs = takeSnapshot().elements.map((e) => e.ref);
      expect(new Set(refs).size, `${name}: ${refs.join(", ")}`).toBe(refs.length);
    });

    expect(seen).toEqual(["intro", "login", "home", "send", "confirm", "pin", "done"]);
  }, 15000);

  it("is guided through all nine steps by semantic refs alone, with no wrong taps", async () => {
    const user = userEvent.setup();
    const steps = resolveSteps(scenarioJson as Scenario, {
      id: 1,
      appId: "bada-bank",
      scenarioId: "send-allowance",
      source: "MANUAL",
      steps: HAND_MAPPING,
    } satisfies AppMapping);
    const events: { type: GuideEventType; intentKey?: string }[] = [];
    const machine = createGuideMachine({ steps, mode: "guide", emit: (type, extra) => events.push({ type, ...extra }) });
    render(
      <GuideProvider machine={machine}>
        <BadaBank recipientName="손주" onFinish={() => {}} />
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
