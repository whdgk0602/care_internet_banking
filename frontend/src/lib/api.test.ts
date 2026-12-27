import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, LOAD_TIMEOUT_MS, classifyDestination, fetchMapping, fetchNavMapping, fetchScenario, postEvents, postEventsOnExit } from "./api";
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

describe("postEventsOnExit", () => {
  it("posts JSON with keepalive so the request survives page exit", () => {
    const fn = mockFetch(async () => new Response(null, { status: 202 }));
    postEventsOnExit([event]);
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/events");
    expect(init).toMatchObject({ method: "POST", keepalive: true });
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual([event]);
  });

  it("never throws, even when fetch throws synchronously or rejects", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", () => {
      throw new TypeError("fetch unavailable");
    });
    expect(() => postEventsOnExit([event])).not.toThrow();

    mockFetch(async () => {
      throw new TypeError("network down");
    });
    expect(() => postEventsOnExit([event])).not.toThrow();
    await new Promise((r) => setTimeout(r, 0)); // let the rejection be handled
  });

  it("does nothing for an empty batch", () => {
    const fn = mockFetch(async () => new Response(null, { status: 202 }));
    postEventsOnExit([]);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("loading timeout", () => {
  it("gives up after LOAD_TIMEOUT_MS when the backend accepts but never answers", async () => {
    // Review finding I2: a stalled backend used to leave the practice on the loading screen forever.
    vi.useFakeTimers();
    try {
      mockFetch(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            // Hangs forever unless the caller aborts through a signal.
            (init as RequestInit | undefined)?.signal?.addEventListener("abort", () =>
              reject(new DOMException("aborted", "AbortError")),
            );
          }),
      );
      let settled: unknown = "pending";
      fetchScenario("send-allowance").catch((e) => {
        settled = e;
      });

      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS - 1);
      expect(settled).toBe("pending");
      await vi.advanceTimersByTimeAsync(1);

      const error = settled as ApiError;
      expect(error).toBeInstanceOf(ApiError);
      expect(error.status).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("classifyDestination", () => {
  it("POSTs the text and returns the destination", async () => {
    const fn = vi.fn(async () => Response.json({ destination: "bills" }));
    vi.stubGlobal("fetch", fn);
    expect(await classifyDestination("전기세")).toBe("bills");
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/destinations/classify");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ text: "전기세" });
  });

  it("is null for an unknown key, an error status or a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ destination: "loan" })));
    expect(await classifyDestination("대출")).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ destination: null }, { status: 429 })));
    expect(await classifyDestination("x")).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await classifyDestination("x")).toBeNull();
  });
});

describe("fetchNavMapping", () => {
  it("GETs the approved route mapping of an app", async () => {
    const mapping = { id: 3, appId: "neulbom-bank", routes: [], source: "AI" };
    const fn = vi.fn(async () => Response.json(mapping));
    vi.stubGlobal("fetch", fn);
    expect(await fetchNavMapping("neulbom-bank")).toEqual(mapping);
    expect((fn.mock.calls[0] as unknown as [string])[0]).toBe("http://localhost:8080/api/apps/neulbom-bank/nav-mapping");
  });

  it("throws ApiError 404 when none is approved", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    await expect(fetchNavMapping("neulbom-bank")).rejects.toMatchObject({ name: "ApiError", status: 404 });
  });
});
