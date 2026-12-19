import type { AppMapping, Intent, Scenario } from "./types";

/** One step of a specific app: what to do (intent) and where to do it (screen, element). */
export type ResolvedStep = {
  intent: Intent;
  screen: string;
  elementKey: string;
  submitElementKey: string | null;
};

/**
 * Joins a scenario's intents onto an app's mapping, in the app's own order.
 * The backend validates mappings before approval; this throw is a last line of defense.
 */
export function resolveSteps(scenario: Scenario, mapping: AppMapping): ResolvedStep[] {
  const intents = new Map(scenario.stages.flat().map((intent) => [intent.key, intent]));

  return mapping.steps.map((step) => {
    const intent = intents.get(step.intentKey);
    if (!intent) {
      throw new Error(`Mapping step names unknown intent "${step.intentKey}" for scenario "${scenario.id}"`);
    }
    return {
      intent,
      screen: step.screen,
      elementKey: step.elementKey,
      submitElementKey: step.submitElementKey ?? null,
    };
  });
}
