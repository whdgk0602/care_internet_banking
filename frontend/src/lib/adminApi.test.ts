import { afterEach, describe, expect, it, vi } from "vitest";
import { approveMapping, approveNavMapping, fetchCapture, fetchMetrics, fetchNavDrafts, fetchScreens, generateAiMapping, generateNavMapping, putScreens } from "./adminApi";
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

describe("putScreens", () => {
  const screens = [{ title: "홈", elements: [{ ref: "@button:이체", role: "button" as const, name: "이체" }] }];

  it("PUTs the screens as JSON with the admin token and returns the count", async () => {
    const fn = vi.fn(async () => Response.json({ count: 1 }));
    vi.stubGlobal("fetch", fn);

    const result = await putScreens("dotori-bank", screens, "dev-admin");

    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/apps/dotori-bank/screens");
    expect(init.method).toBe("PUT");
    expect((init.headers as Record<string, string>)["X-Admin-Token"]).toBe("dev-admin");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual({ screens, transitions: [] });
    expect(result).toEqual({ count: 1 });
  });

  it("sends the links between screens with them", async () => {
    const fn = vi.fn(async () => Response.json({ count: 1 }));
    vi.stubGlobal("fetch", fn);
    const transitions = [{ from: 0, elementRef: "@button:이체", to: 1 }];

    await putScreens("neulbom-bank", screens, "dev-admin", transitions);

    const [, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ screens, transitions });
  });

  it("throws ApiError with status 401 for a wrong token", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));

    await expect(putScreens("dotori-bank", screens, "x")).rejects.toMatchObject({ name: "ApiError", status: 401 });
  });
});

describe("fetchScreens", () => {
  it("GETs the captured screens with the admin token", async () => {
    const fn = vi.fn(async () => Response.json({ screens: [{ seq: 0, title: "t" }] }));
    vi.stubGlobal("fetch", fn);

    const result = await fetchScreens("dotori-bank", "dev-admin");

    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/apps/dotori-bank/screens");
    expect((init.headers as Record<string, string>)["X-Admin-Token"]).toBe("dev-admin");
    expect(result).toEqual([{ seq: 0, title: "t" }]);
  });
});

describe("generateAiMapping", () => {
  it("POSTs and returns the result for 201", async () => {
    const fn = vi.fn(async () => Response.json({ mappingId: 3, errors: [] }, { status: 201 }));
    vi.stubGlobal("fetch", fn);

    const result = await generateAiMapping("dotori-bank", "send-allowance", "dev-admin");

    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/apps/dotori-bank/scenarios/send-allowance/ai-mappings");
    expect(init.method).toBe("POST");
    expect(result).toMatchObject({ mappingId: 3 });
  });

  it("returns the result for 422 too, with the errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ mappingId: null, errors: ["Missing intent: login"] }, { status: 422 })));

    await expect(generateAiMapping("a", "s", "t")).resolves.toMatchObject({ mappingId: null, errors: ["Missing intent: login"] });
  });

  it("throws ApiError with the status for 409 and 503", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "x" }, { status: 503 })));
    await expect(generateAiMapping("a", "s", "t")).rejects.toMatchObject({ name: "ApiError", status: 503 });

    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "x" }, { status: 409 })));
    await expect(generateAiMapping("a", "s", "t")).rejects.toMatchObject({ name: "ApiError", status: 409 });
  });
});

describe("approveMapping", () => {
  it("POSTs the approval with the admin token", async () => {
    const fn = vi.fn(async () => Response.json({ id: 3, status: "APPROVED" }));
    vi.stubGlobal("fetch", fn);

    await approveMapping(3, "dev-admin");

    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/mappings/3/approve");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["X-Admin-Token"]).toBe("dev-admin");
  });

  it("throws ApiError on failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    await expect(approveMapping(3, "x")).rejects.toMatchObject({ name: "ApiError", status: 401 });
  });
});

describe("route mapping admin API", () => {
  it("reads captured screens with their links", async () => {
    const fn = vi.fn(async () => Response.json({ screens: [{ seq: 0 }], transitions: [{ from: 0, elementRef: "@button:a", to: 1 }] }));
    vi.stubGlobal("fetch", fn);
    const capture = await fetchCapture("neulbom-bank", "dev-admin");
    expect(capture.transitions).toHaveLength(1);
    expect((fn.mock.calls[0] as unknown as [string])[0]).toBe("http://localhost:8080/api/apps/neulbom-bank/screens");
  });

  it("returns 201 and 422 nav results and throws on other statuses", async () => {
    const result = { id: null, routes: [], missing: [{ destination: "bills", reason: "지도에 길이 없음" }], aiCalls: 1, cacheHits: 0 };
    const fn = vi.fn(async () => Response.json(result, { status: 422 }));
    vi.stubGlobal("fetch", fn);
    expect(await generateNavMapping("neulbom-bank", "dev-admin")).toEqual(result);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/apps/neulbom-bank/nav-mappings");
    expect(init.method).toBe("POST");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
    await expect(generateNavMapping("neulbom-bank", "dev-admin")).rejects.toMatchObject({ status: 503 });
  });

  it("lists drafts and approves one", async () => {
    const fn = vi.fn(async () => Response.json([{ id: 7 }]));
    vi.stubGlobal("fetch", fn);
    expect(await fetchNavDrafts("neulbom-bank", "dev-admin")).toEqual([{ id: 7 }]);
    expect((fn.mock.calls[0] as unknown as [string])[0]).toBe("http://localhost:8080/api/apps/neulbom-bank/nav-mappings?status=DRAFT");
    const approve = vi.fn(async () => Response.json({ id: 7, status: "APPROVED" }));
    vi.stubGlobal("fetch", approve);
    await approveNavMapping(7, "dev-admin");
    const [url, init] = approve.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:8080/api/nav-mappings/7/approve");
    expect(init.method).toBe("POST");
  });
});
