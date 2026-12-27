import type { ScreenSnapshot } from "@/guide/locator";
import type { NavRoute } from "@/nav/types";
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

/** Menu finding for one destination; rates and medians are null when nobody got that far. */
export type NavMetrics = {
  destination: string;
  started: number;
  arrived: number;
  avgOffPath: number;
  recoveredRate: number | null;
  medianSeconds: number | null;
  medianTaps: number | null;
  byMethod: { button: number; keyword: number; ai: number };
};

export async function fetchNavMetrics(appId: string, token: string): Promise<NavMetrics[]> {
  const path = `/api/metrics/navigation?appId=${encodeURIComponent(appId)}`;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { headers: { "X-Admin-Token": token } });
  } catch (e) {
    throw new ApiError(`Network error for ${path}: ${String(e)}`, null);
  }
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
  return (await response.json()) as NavMetrics[];
}

/** Tapping elementRef on screen `from` led to screen `to` (indexes into the screens sent with it). */
export type ScreenTransition = { from: number; elementRef: string; to: number };

/** Replaces the captured screens of a demo app and the links between them. A wrong token is ApiError with status 401. */
export async function putScreens(
  appId: string,
  screens: ScreenSnapshot[],
  token: string,
  transitions: ScreenTransition[] = [],
): Promise<{ count: number }> {
  const path = `/api/apps/${encodeURIComponent(appId)}/screens`;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "PUT",
      headers: { "X-Admin-Token": token, "Content-Type": "application/json" },
      body: JSON.stringify({ screens, transitions }),
    });
  } catch (e) {
    throw new ApiError(`Network error for ${path}: ${String(e)}`, null);
  }
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
  return (await response.json()) as { count: number };
}

export type ScreenSummary = { seq: number; title: string; screenHash: string; elementCount: number; capturedAt: string };

export type AiStep = {
  intentKey: string;
  screen: string;
  elementKey: string;
  submitElementKey: string | null;
  confidence: number;
  reason: string;
  moneyCritical: boolean;
  handoff: boolean;
};

export type AiMappingResult = {
  mappingId: number | null;
  steps: AiStep[];
  errors: string[];
  accuracy: { correct: number; total: number } | null;
  aiCalls: number;
  cacheHits: number;
};

async function adminRequest(path: string, token: string, method: "GET" | "POST"): Promise<Response> {
  try {
    return await fetch(`${API_BASE_URL}${path}`, { method, headers: { "X-Admin-Token": token } });
  } catch (e) {
    throw new ApiError(`Network error for ${path}: ${String(e)}`, null);
  }
}

/** The app's captured screens, oldest first, and the links between them (the app's map). */
export async function fetchCapture(
  appId: string,
  token: string,
): Promise<{ screens: ScreenSummary[]; transitions: ScreenTransition[] }> {
  const path = `/api/apps/${encodeURIComponent(appId)}/screens`;
  const response = await adminRequest(path, token, "GET");
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
  const body = (await response.json()) as { screens: ScreenSummary[]; transitions?: ScreenTransition[] };
  return { screens: body.screens, transitions: body.transitions ?? [] };
}

/** The app's captured screens, oldest first. A wrong token is ApiError with status 401. */
export async function fetchScreens(appId: string, token: string): Promise<ScreenSummary[]> {
  return (await fetchCapture(appId, token)).screens;
}

/**
 * Asks the AI for a draft mapping. 201 (draft made) and 422 (incomplete, with errors) both come back
 * as a result; 409 (no screens), 503 (AI unavailable) and others are ApiError with the status.
 */
export async function generateAiMapping(appId: string, scenarioId: string, token: string): Promise<AiMappingResult> {
  const path = `/api/apps/${encodeURIComponent(appId)}/scenarios/${encodeURIComponent(scenarioId)}/ai-mappings`;
  const response = await adminRequest(path, token, "POST");
  if (response.status !== 201 && response.status !== 422) {
    throw new ApiError(`Request failed for ${path}`, response.status);
  }
  return (await response.json()) as AiMappingResult;
}

/** Approves a draft: it replaces the app's approved mapping. */
export async function approveMapping(id: number, token: string): Promise<void> {
  const path = `/api/mappings/${id}/approve`;
  const response = await adminRequest(path, token, "POST");
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
}

/** id is null when a destination is missing: then nothing was saved and missing says why. */
export type NavMappingResult = {
  id: number | null;
  routes: NavRoute[];
  missing: { destination: string; reason: string }[];
  aiCalls: number;
  cacheHits: number;
};

export type NavMappingSummary = {
  id: number;
  appId: string;
  status: "DRAFT" | "APPROVED" | "RETIRED";
  source: "MANUAL" | "AI";
  routes: NavRoute[];
  createdAt: string;
};

/**
 * Asks the AI which screen each destination is and builds the routes on the captured map. 201 (draft)
 * and 422 (a destination missing) both come back as a result; 409, 503 and others are ApiError.
 */
export async function generateNavMapping(appId: string, token: string): Promise<NavMappingResult> {
  const path = `/api/apps/${encodeURIComponent(appId)}/nav-mappings`;
  const response = await adminRequest(path, token, "POST");
  if (response.status !== 201 && response.status !== 422) {
    throw new ApiError(`Request failed for ${path}`, response.status);
  }
  return (await response.json()) as NavMappingResult;
}

/** Route mapping drafts waiting for approval, newest first. */
export async function fetchNavDrafts(appId: string, token: string): Promise<NavMappingSummary[]> {
  const path = `/api/apps/${encodeURIComponent(appId)}/nav-mappings?status=DRAFT`;
  const response = await adminRequest(path, token, "GET");
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
  return (await response.json()) as NavMappingSummary[];
}

/** Approves a route mapping draft: it replaces the app's approved one. */
export async function approveNavMapping(id: number, token: string): Promise<void> {
  const path = `/api/nav-mappings/${id}/approve`;
  const response = await adminRequest(path, token, "POST");
  if (!response.ok) throw new ApiError(`Request failed for ${path}`, response.status);
}
