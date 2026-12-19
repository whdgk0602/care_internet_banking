import { describe, expect, it } from "vitest";
import scenarioJson from "../../../backend/src/main/resources/scenarios/send-allowance.json";
import practiceMappingJson from "../../../backend/src/main/resources/mappings/practice-bank/send-allowance.json";
import { MONEY_CONFIDENCE_MIN, needsHandoff, resolveSteps } from "./resolveSteps";
import type { AppMapping, Scenario } from "./types";

// The real backend data files are used so the frontend cannot drift from the backend contract.
const scenario = scenarioJson as Scenario;
const practiceMapping: AppMapping = { id: 1, source: "MANUAL", ...practiceMappingJson };

describe("resolveSteps", () => {
  it("attaches intents in the practice bank's mapping order", () => {
    const steps = resolveSteps(scenario, practiceMapping);

    expect(steps).toHaveLength(9);
    expect(steps[3].intent.key).toBe("select-bank");
    expect(steps[4]).toMatchObject({
      screen: "recipient",
      elementKey: "account-input",
      submitElementKey: "recipient-next",
    });
    expect(steps[0].submitElementKey).toBeNull();
  });

  it("follows a different app's order inside the same stage", () => {
    const amountFirst: AppMapping = {
      ...practiceMapping,
      appId: "other-bank",
      steps: [
        practiceMapping.steps[0],
        practiceMapping.steps[1],
        practiceMapping.steps[2],
        practiceMapping.steps[5], // enter-amount first
        practiceMapping.steps[3],
        practiceMapping.steps[4],
        ...practiceMapping.steps.slice(6),
      ],
    };

    const steps = resolveSteps(scenario, amountFirst);

    expect(steps[3].intent.key).toBe("enter-amount");
    expect(steps[4].intent.key).toBe("select-bank");
  });

  it("throws when the mapping names an intent the scenario does not have", () => {
    const broken: AppMapping = {
      ...practiceMapping,
      steps: [{ intentKey: "no-such-intent", screen: "x", elementKey: "y" }],
    };

    expect(() => resolveSteps(scenario, broken)).toThrow(/no-such-intent/);
  });
});

describe("resolveSteps: stage and confidence", () => {
  it("numbers each step by its scenario stage", () => {
    const steps = resolveSteps(scenario, practiceMapping);

    expect(steps.map((s) => s.stage)).toEqual([0, 1, 2, 3, 3, 3, 4, 5, 6]);
  });

  it("carries AI confidence, null for hand-made steps", () => {
    const withConfidence: AppMapping = {
      ...practiceMapping,
      steps: practiceMapping.steps.map((s, i) => (i === 6 ? { ...s, confidence: 0.5 } : s)),
    };

    const steps = resolveSteps(scenario, withConfidence);

    expect(steps[0].confidence).toBeNull();
    expect(steps[6].confidence).toBe(0.5);
  });

  it("asks for a hand-off only on a money step the AI is unsure about", () => {
    const steps = resolveSteps(scenario, practiceMapping);
    const confirm = steps[6]; // moneyCritical
    const done = steps[8]; // not money

    expect(needsHandoff({ ...confirm, confidence: MONEY_CONFIDENCE_MIN - 0.01 })).toBe(true);
    expect(needsHandoff({ ...confirm, confidence: MONEY_CONFIDENCE_MIN })).toBe(false);
    expect(needsHandoff({ ...confirm, confidence: null })).toBe(false);
    expect(needsHandoff({ ...done, confidence: 0.1 })).toBe(false);
  });
});
