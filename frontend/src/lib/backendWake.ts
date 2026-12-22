import { API_BASE_URL } from "./api";

/**
 * The deployed backend (Render free plan) sleeps after 15 idle minutes and takes about a
 * minute or more to wake. Pages ping /api/health until it answers before they load anything, so a
 * senior sees "waking" instead of the 8-second load timeout's error screen.
 */

/** One health ping gives up after this long. */
export const HEALTH_TIMEOUT_MS = 5000;
/** Pause between pings while the backend is waking. */
export const WAKE_RETRY_MS = 3000;
/**
 * Stop waiting after this long and offer a retry. A free-plan instance has a small CPU share,
 * so a cold Spring Boot start can take a couple of minutes (review I1).
 */
export const WAKE_DEADLINE_MS = 180_000;
/** Show the "waking" notice once a wait has lasted this long. */
export const WAKING_NOTICE_AFTER_MS = 3000;

/** True when /api/health answers 2xx in time. Never throws. */
export async function pingHealth(timeoutMs: number = HEALTH_TIMEOUT_MS, signal?: AbortSignal): Promise<boolean> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  const timer = setTimeout(abort, timeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, { signal: controller.signal, cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);
    signal?.addEventListener("abort", done);
    function done() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    }
  });
}

/** Pings until the backend answers (true), the deadline passes or the caller aborts (false). */
export async function waitForBackend(
  opts: { deadlineMs?: number; retryMs?: number; signal?: AbortSignal } = {},
): Promise<boolean> {
  const { deadlineMs = WAKE_DEADLINE_MS, retryMs = WAKE_RETRY_MS, signal } = opts;
  const deadline = Date.now() + deadlineMs;
  while (!signal?.aborted) {
    const left = deadline - Date.now();
    if (left <= 0) return false;
    if (await pingHealth(Math.min(HEALTH_TIMEOUT_MS, left), signal)) return true;
    if (signal?.aborted || Date.now() >= deadline) return false;
    await pause(Math.min(retryMs, deadline - Date.now()), signal);
  }
  return false;
}
