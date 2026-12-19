import type { ScreenSnapshot } from "@/guide/locator";
import { API_BASE_URL, ApiError } from "./api";

/** Where the owner's admin token is kept for this browser tab (set on the metrics page). */
export const ADMIN_TOKEN_KEY = "firststep.adminToken";

export type StepMetric = { intentKey: string; started: number; completed: number; wrongTaps: number };

export type ScenarioMetrics = {
  runs: number;
  guideCompleted: number;
  soloCompletedWithoutHelp: number;
  soloCompletedWithHelp: number;
  steps: StepMetric[];
  answers: { yes: number; not_yet: number; unsure: number };
};

/** Owner-only metrics. A wrong token is ApiError with status 401. */
export async function fetchMetrics(scenarioId: string, appId: string, token: string): Promise<ScenarioMetrics> {
  const path = `/api/metrics/scenarios/${encodeURIComponent(scenarioId)}?appId=${encodeURIComponent(appId)}`;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { headers: { "X-Admin-Token": token } });
  } catch (e) {
    throw new ApiError(`Network error for ${path}: ${String(e)}`, null);
  }
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
  return (await response.json()) as ScenarioMetrics;
}

/** Replaces the captured screens of a demo app. A wrong token is ApiError with status 401. */
export async function putScreens(appId: string, screens: ScreenSnapshot[], token: string): Promise<{ count: number }> {
  const path = `/api/apps/${encodeURIComponent(appId)}/screens`;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "PUT",
      headers: { "X-Admin-Token": token, "Content-Type": "application/json" },
      body: JSON.stringify({ screens }),
    });
  } catch (e) {
    throw new ApiError(`Network error for ${path}: ${String(e)}`, null);
  }
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
  return (await response.json()) as { count: number };
}
