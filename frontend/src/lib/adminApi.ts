import { API_BASE_URL, ApiError } from "./api";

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
