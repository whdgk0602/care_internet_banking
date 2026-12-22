import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "./api";
import { HEALTH_TIMEOUT_MS, WAKE_DEADLINE_MS, pingHealth, waitForBackend } from "./backendWake";

function mockFetch(impl: (url: string, init?: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

/** A fetch that never answers until its signal is aborted, like a backend still booting. */
const hanging = (_url: string, init?: RequestInit) =>
  new Promise<Response>((_, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("pingHealth", () => {
  it("is true when health answers 2xx", async () => {
    const fn = mockFetch(async () => new Response('{"status":"ok"}', { status: 200 }));
    await expect(pingHealth()).resolves.toBe(true);
    expect(fn.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/health`);
  });

  it("is false on an error status or a network error, without throwing", async () => {
    mockFetch(async () => new Response(null, { status: 503 }));
    await expect(pingHealth()).resolves.toBe(false);
    mockFetch(async () => {
      throw new TypeError("network down");
    });
    await expect(pingHealth()).resolves.toBe(false);
  });

  it("abandons a ping that hangs past HEALTH_TIMEOUT_MS", async () => {
    mockFetch(hanging);
    let result: boolean | undefined;
    void pingHealth().then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS - 1);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toBe(false);
  });
});

describe("waitForBackend", () => {
  it("waits through two failed pings and resolves once health answers", async () => {
    const answers = [
      () => Promise.reject(new TypeError("down")),
      () => Promise.resolve(new Response(null, { status: 503 })),
      () => Promise.resolve(new Response('{"status":"ok"}', { status: 200 })),
    ];
    const fn = mockFetch(() => answers[Math.min(fn.mock.calls.length - 1, 2)]());
    const waiting = waitForBackend();
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(waiting).resolves.toBe(true);
    expect(fn).toHaveBeenCalledTimes(3);
    for (const call of fn.mock.calls) expect(call[0]).toBe(`${API_BASE_URL}/api/health`);
  });

  it("keeps waiting well past 90 seconds, since a free-plan cold start can take minutes", async () => {
    const fn = mockFetch(async () => {
      if (Date.now() - started >= 150_000) return new Response('{"status":"ok"}', { status: 200 });
      throw new TypeError("still booting");
    });
    const started = Date.now();
    let result: boolean | undefined;
    void waitForBackend().then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(160_000);
    expect(result).toBe(true);
    expect(fn.mock.calls.length).toBeGreaterThan(1);
  });

  it("gives up at the deadline", async () => {
    mockFetch(async () => {
      throw new TypeError("down");
    });
    let result: boolean | undefined;
    void waitForBackend().then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(WAKE_DEADLINE_MS - 1_000);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(result).toBe(false);
  });

  it("gives up at the deadline even when pings hang", async () => {
    mockFetch(hanging);
    let result: boolean | undefined;
    void waitForBackend().then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(WAKE_DEADLINE_MS + HEALTH_TIMEOUT_MS);
    expect(result).toBe(false);
  });

  it("stops when the caller aborts", async () => {
    const fn = mockFetch(async () => {
      throw new TypeError("down");
    });
    const controller = new AbortController();
    let result: boolean | undefined;
    void waitForBackend({ signal: controller.signal }).then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(4_000);
    controller.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(result).toBe(false);
    const calls = fn.mock.calls.length;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(fn.mock.calls.length).toBe(calls);
  });
});
