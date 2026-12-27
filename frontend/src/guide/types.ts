// Shared data contract with the backend (see plan "공용 데이터 형식").

export type Completion =
  | { type: "tap" }
  | { type: "value"; expected: string };

export interface Intent {
  key: string;
  guideText: string;
  moneyCritical: boolean;
  completion: Completion;
}

export interface Scenario {
  id: string;
  title: string;
  /** Order between stages is fixed; intents inside one stage may appear in any order per app. */
  stages: Intent[][];
}

export interface MappingStep {
  intentKey: string;
  screen: string;
  elementKey: string;
  submitElementKey?: string;
  /** The AI's 0-1 certainty for an AI-made step; absent for a hand-made one. */
  confidence?: number;
}

export interface AppMapping {
  id: number;
  appId: string;
  scenarioId: string;
  steps: MappingStep[];
  source: "MANUAL" | "AI";
}

export type GuideMode = "guide" | "solo";

export type GuideEventType =
  | "run_started"
  | "step_started"
  | "step_completed"
  | "wrong_tap"
  | "help_requested"
  | "scenario_completed"
  | "abandoned"
  | "intent_answer"
  | "nav_started"
  | "nav_off_path"
  | "nav_recovered"
  | "nav_popup_closed"
  | "nav_arrived"
  | "nav_abandoned";

export type IntentAnswer = "yes" | "not_yet" | "unsure";

export interface GuideEvent {
  sessionId: string;
  runId: string;
  scenarioId: string;
  appId: string;
  mode: GuideMode;
  type: GuideEventType;
  intentKey?: string;
  answer?: IntentAnswer;
  /** Menu finding only: how the destination was picked, the off-route screen, or the tap count. */
  detail?: string;
  clientTs: string;
}
