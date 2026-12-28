import { postEvents, postEventsOnExit } from "@/lib/api";
import type { GuideEvent, GuideEventType, GuideMode, IntentAnswer } from "./types";

const FLUSH_INTERVAL_MS = 2000;
const FLUSH_SIZE = 10;

export type EventQueue = {
  push(type: GuideEventType, extra?: { intentKey?: string; answer?: string; detail?: string }): void;
  flush(): Promise<void>;
  flushOnExit(): void;
};

/**
 * Batches measurement events: sends every 2 seconds or as soon as 10 pile up.
 * Measurement must never break the practice, so nothing here throws.
 * Events that fail to send are dropped, not retried.
 */
export function createEventQueue(
  base: { sessionId: string; runId: string; scenarioId: string; appId: string; getMode: () => GuideMode },
  send: (events: GuideEvent[]) => Promise<void> = postEvents,
  sendOnExit: (events: GuideEvent[]) => void = postEventsOnExit,
): EventQueue {
  let buffer: GuideEvent[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  function take(): GuideEvent[] {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    const batch = buffer;
    buffer = [];
    return batch;
  }

  async function flush(): Promise<void> {
    const batch = take();
    if (batch.length === 0) return;
    try {
      await send(batch);
    } catch (e) {
      console.warn("event flush failed", e);
    }
  }

  return {
    push(type, extra) {
      // Built field by field so nothing but the agreed keys can ever leave the browser.
      const event: GuideEvent = {
        sessionId: base.sessionId,
        runId: base.runId,
        scenarioId: base.scenarioId,
        appId: base.appId,
        mode: base.getMode(),
        type,
        clientTs: new Date().toISOString(),
      };
      if (extra?.intentKey !== undefined) event.intentKey = extra.intentKey;
      if (extra?.answer !== undefined) event.answer = extra.answer as IntentAnswer;
      if (extra?.detail !== undefined) event.detail = extra.detail;
      buffer.push(event);

      if (buffer.length >= FLUSH_SIZE) {
        void flush();
      } else if (timer === null) {
        timer = setTimeout(() => void flush(), FLUSH_INTERVAL_MS);
      }
    },

    flush,

    flushOnExit() {
      const batch = take();
      if (batch.length === 0) return;
      try {
        sendOnExit(batch);
      } catch (e) {
        console.warn("exit flush failed", e);
      }
    },
  };
}
