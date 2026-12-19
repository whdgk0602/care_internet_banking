import { describe, expect, it } from "vitest";
import scenarioJson from "../../../backend/src/main/resources/scenarios/send-allowance.json";
import practiceMappingJson from "../../../backend/src/main/resources/mappings/practice-bank/send-allowance.json";
import { resolveSteps } from "./resolveSteps";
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
