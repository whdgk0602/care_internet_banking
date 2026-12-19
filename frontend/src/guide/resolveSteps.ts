import type { AppMapping, Intent, Scenario } from "./types";

/** One step of a specific app: what to do (intent) and where to do it (screen, element). */
export type ResolvedStep = {
  intent: Intent;
  screen: string;
  elementKey: string;
  submitElementKey: string | null;
  /** The scenario stage this intent belongs to: intents of one stage may be done in any order. */
  stage: number;
  /** The AI's certainty for this step, null when a person made the mapping. */
  confidence: number | null;
};

/** Below this certainty the guide does not point at a money step; it sends the person to family or staff. */
export const MONEY_CONFIDENCE_MIN = 0.9;

/** A money step the AI is not sure about: pointing at the wrong place could move money wrongly. */
export function needsHandoff(step: ResolvedStep): boolean {
  return step.intent.moneyCritical && step.confidence !== null && step.confidence < MONEY_CONFIDENCE_MIN;
}

/**
 * Joins a scenario's intents onto an app's mapping, in the app's own order.
 * The backend validates mappings before approval; this throw is a last line of defense.
 */
export function resolveSteps(scenario: Scenario, mapping: AppMapping): ResolvedStep[] {
  const intents = new Map(scenario.stages.flat().map((intent) => [intent.key, intent]));
  const stageOf = new Map(scenario.stages.flatMap((stage, i) => stage.map((intent) => [intent.key, i] as const)));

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
      stage: stageOf.get(step.intentKey)!,
      confidence: step.confidence ?? null,
    };
  });
}
