import type { AppMapping, GuideEvent, Scenario } from "@/guide/types";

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

async function getJson<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`);
  } catch (e) {
    throw new ApiError(`Network error for ${path}: ${String(e)}`, null);
  }
  if (!response.ok) {
    throw new ApiError(`Request failed for ${path}`, response.status);
  }
  return (await response.json()) as T;
}

export function fetchScenario(id: string): Promise<Scenario> {
  return getJson<Scenario>(`/api/scenarios/${encodeURIComponent(id)}`);
}

export function fetchMapping(appId: string, scenarioId: string): Promise<AppMapping> {
  return getJson<AppMapping>(
    `/api/apps/${encodeURIComponent(appId)}/scenarios/${encodeURIComponent(scenarioId)}/mapping`,
  );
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
