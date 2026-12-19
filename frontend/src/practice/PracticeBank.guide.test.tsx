import { screen, render, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import scenarioJson from "../../../backend/src/main/resources/scenarios/send-allowance.json";
import mappingJson from "../../../backend/src/main/resources/mappings/practice-bank/send-allowance.json";
import { GuideProvider } from "@/guide/GuideProvider";
import { createGuideMachine } from "@/guide/guideMachine";
import { resolveSteps } from "@/guide/resolveSteps";
import type { AppMapping, GuideEventType, Scenario } from "@/guide/types";
import { PracticeBank } from "./PracticeBank";

// Integration: the real backend mapping + the real guide engine + the practice bank screens.
const steps = resolveSteps(scenarioJson as Scenario, { id: 1, source: "MANUAL", ...mappingJson } as AppMapping);

async function press(user: UserEvent, digits: string) {
  for (const d of digits) await user.click(screen.getByRole("button", { name: d }));
}

describe("PracticeBank with the guide module", () => {
  it("is guided through all nine steps with no wrong taps", async () => {
    const user = userEvent.setup();
    const events: { type: GuideEventType; intentKey?: string }[] = [];
    const machine = createGuideMachine({ steps, mode: "guide", emit: (type, extra) => events.push({ type, ...extra }) });
    const atStep = (key: string) => waitFor(() => expect(machine.state().current?.intent.key).toBe(key));
    render(
      <GuideProvider machine={machine}>
        <PracticeBank recipientName="민수" onFinish={() => {}} />
      </GuideProvider>,
    );

    await user.click(screen.getByRole("button", { name: "다음" }));
    await atStep("login");
    await press(user, "1234");
    await atStep("open-transfer");
    await user.click(await screen.findByRole("button", { name: "보내기" }));
    await atStep("select-bank");
    await user.click(screen.getByRole("button", { name: "새싹은행" }));
    await atStep("enter-account");
    await press(user, "32101234567");
    await waitFor(() => expect(machine.state().highlightKey).toBe("recipient-next"));
    await user.click(screen.getByRole("button", { name: "다음" }));
    await atStep("enter-amount");
    await press(user, "50000");
    await waitFor(() => expect(machine.state().highlightKey).toBe("amount-next"));
    await user.click(screen.getByRole("button", { name: "다음" }));
    await atStep("confirm");
    await user.click(screen.getByRole("button", { name: "보내기" }));
    await atStep("enter-pin");
    await press(user, "5678");
    await atStep("check-done");
    await user.click(await screen.findByRole("button", { name: "확인" }));

    expect(machine.state().completed).toBe(true);
    expect(events.filter((e) => e.type === "wrong_tap")).toEqual([]);
    expect(events.filter((e) => e.type === "step_completed").map((e) => e.intentKey)).toEqual(
      steps.map((s) => s.intent.key),
    );
  }, 15000); // nine screens of userEvent typing: close to the 5s default under CPU load (review finding M4)

  it("blocks a decoy button in guide mode and records one wrong tap", async () => {
    const user = userEvent.setup();
    const events: GuideEventType[] = [];
    const machine = createGuideMachine({ steps, mode: "guide", emit: (type) => events.push(type) });
    render(
      <GuideProvider machine={machine}>
        <PracticeBank recipientName="민수" onFinish={() => {}} />
      </GuideProvider>,
    );
    await user.click(screen.getByRole("button", { name: "다음" }));
    await press(user, "1234");
    await screen.findByRole("button", { name: "보내기" });

    await user.click(screen.getByRole("button", { name: "거래내역" }));

    expect(events.filter((t) => t === "wrong_tap")).toHaveLength(1);
    expect(screen.queryByText(/보내기'만 해볼 수 있어요/)).not.toBeInTheDocument();
  });
});
