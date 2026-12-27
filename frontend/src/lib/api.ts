import type { AppMapping, GuideEvent, Scenario } from "@/guide/types";
import type { NavMapping } from "@/nav/types";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** A load that takes longer than this gives up, so a stalled backend shows the retry screen. */
export const LOAD_TIMEOUT_MS = 8000;

async function getJson<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOAD_TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, { signal: controller.signal });
    } catch (e) {
      throw new ApiError(`Network error for ${path}: ${String(e)}`, null);
    }
    if (!response.ok) {
      throw new ApiError(`Request failed for ${path}`, response.status);
    }
    try {
      return (await response.json()) as T;
    } catch (e) {
      // The body can stall or be cut off too; that is a network failure for the caller.
      throw new ApiError(`Bad response body for ${path}: ${String(e)}`, null);
    }
  } finally {
    clearTimeout(timer);
  }
}

export function fetchScenario(id: string): Promise<Scenario> {
  return getJson<Scenario>(`/api/scenarios/${encodeURIComponent(id)}`);
}

export function fetchMapping(appId: string, scenarioId: string): Promise<AppMapping> {
  return getJson<AppMapping>(
    `/api/apps/${encodeURIComponent(appId)}/scenarios/${encodeURIComponent(scenarioId)}/mapping`,
  );
}

/** The approved route mapping of a practice app; ApiError with status 404 when none is approved. */
export function fetchNavMapping(appId: string): Promise<NavMapping> {
  return getJson<NavMapping>(`/api/apps/${encodeURIComponent(appId)}/nav-mapping`);
}

const DESTINATION_KEYS = ["transfer", "balance", "history", "bills"] as const;
type DestinationKeyAnswer = (typeof DESTINATION_KEYS)[number];

/**
 * Asks the server's AI which destination a spoken sentence means (the last resort after the keyword
 * list). Never throws: any failure or "don't know" is null, and the screen falls back to the buttons.
 */
export async function classifyDestination(text: string): Promise<DestinationKeyAnswer | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/destinations/classify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) return null;
    const { destination } = (await response.json()) as { destination?: unknown };
    return DESTINATION_KEYS.find((k) => k === destination) ?? null;
  } catch {
    return null;
  }
}

/** Sends measurement events. Never throws: measurement must not break the practice. */
export async function postEvents(events: GuideEvent[]): Promise<void> {
  if (events.length === 0) return;
  try {
    const response = await fetch(`${API_BASE_URL}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(events),
    });
    if (!response.ok) console.warn(`postEvents failed with status ${response.status}`);
  } catch (e) {
    console.warn("postEvents failed", e);
  }
}

/**
 * Sends the last events while the page is closing. Fire-and-forget, never throws.
 * Uses fetch keepalive rather than navigator.sendBeacon: a cross-origin beacon cannot
 * carry Content-Type: application/json, and the backend only accepts JSON.
 */
export function postEventsOnExit(events: GuideEvent[]): void {
  if (events.length === 0) return;
  try {
    fetch(`${API_BASE_URL}/api/events`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(events),
    }).catch((e) => console.warn("postEventsOnExit failed", e));
  } catch (e) {
    console.warn("postEventsOnExit failed", e);
  }
}
