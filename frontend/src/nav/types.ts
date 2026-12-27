// Shared data contract for menu finding (plan 4). Field names match the server's NavRoute/NavStep.

export type DestinationKey = "transfer" | "balance" | "history" | "bills";

export type Destination = { key: DestinationKey; label: string; emoji: string; description: string };

/** On this screen, tap this element. */
export type NavStep = { screen: string; elementRef: string };

export type NavRoute = {
  destination: DestinationKey;
  targetScreen: string;
  steps: NavStep[];
  /** The AI's 0-1 certainty about the target screen; absent for a hand-made route. */
  confidence?: number;
  /** Why the AI chose that screen; absent for a hand-made route. */
  reason?: string | null;
};

export type NavMapping = { id: number; appId: string; routes: NavRoute[]; source: "MANUAL" | "AI" };

/** The screen as it is now: its title, whether a modal popup covers it, and the refs it shows. */
export type ScreenNow = { title: string; popup: boolean; refs: string[] };

export type ClueKind = "menu" | "search" | "tab" | "back" | "close" | "item";
