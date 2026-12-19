import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchMetrics } from "./adminApi";
import { ApiError } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchMetrics", () => {
  it("sends the admin token header and returns the metrics", async () => {
    const fn = vi.fn(async () => Response.json({ runs: 1 }));
    vi.stubGlobal("fetch", fn);

    const result = await fetchMetrics("send-allowance", "practice-bank", "dev-admin");

    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/metrics/scenarios/send-allowance?appId=practice-bank");
    expect((init.headers as Record<string, string>)["X-Admin-Token"]).toBe("dev-admin");
    expect(result).toEqual({ runs: 1 });
  });

  it("throws ApiError with status 401 for a wrong token", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));

    await expect(fetchMetrics("send-allowance", "practice-bank", "x")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
  });

  it("throws ApiError with no status on a network error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("down"))));

    const error = await fetchMetrics("send-allowance", "practice-bank", "x").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBeNull();
  });
});
