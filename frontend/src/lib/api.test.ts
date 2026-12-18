import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchMapping, fetchScenario, postEvents } from "./api";
import type { GuideEvent } from "@/guide/types";

const event: GuideEvent = {
  sessionId: "00000000-0000-4000-8000-000000000001",
  runId: "00000000-0000-4000-8000-000000000002",
  scenarioId: "send-allowance",
  appId: "practice-bank",
  mode: "guide",
  type: "run_started",
  clientTs: "2026-12-18T10:00:00.000Z",
};

function mockFetch(impl: (...args: unknown[]) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("postEvents", () => {
  it("posts events as JSON to /api/events", async () => {
    const fn = mockFetch(async () => new Response(null, { status: 202 }));
    await postEvents([event]);
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/events");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual([event]);
  });

  it("resolves on network error", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockFetch(async () => {
      throw new TypeError("network down");
    });
    await expect(postEvents([event])).resolves.toBeUndefined();
  });

  it("resolves on server error", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockFetch(async () => new Response("boom", { status: 500 }));
    await expect(postEvents([event])).resolves.toBeUndefined();
  });

  it("does nothing for an empty batch", async () => {
    const fn = mockFetch(async () => new Response(null, { status: 202 }));
    await postEvents([]);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("fetchMapping / fetchScenario", () => {
  it("rejects with ApiError carrying the status on 404", async () => {
    mockFetch(async () => new Response("", { status: 404 }));
    const error = await fetchMapping("practice-bank", "send-allowance").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(404);
  });

  it("rejects with ApiError on network failure", async () => {
    mockFetch(async () => {
      throw new TypeError("network down");
    });
    await expect(fetchScenario("send-allowance")).rejects.toBeInstanceOf(ApiError);
  });

  it("returns parsed JSON from the right URL", async () => {
    const fn = mockFetch(async () => Response.json({ id: "send-allowance", title: "t", stages: [] }));
    const scenario = await fetchScenario("send-allowance");
    expect(scenario.id).toBe("send-allowance");
    expect(fn.mock.calls[0][0]).toBe("http://localhost:8080/api/scenarios/send-allowance");
  });
});
