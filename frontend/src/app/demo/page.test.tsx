import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AppMapping } from "@/guide/types";
import { ApiError, fetchMapping } from "@/lib/api";
import DemoPage from "./page";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchMapping: vi.fn(),
}));

// The backend counts as awake: waiting for a sleeping one is BackendGate's own test.
vi.mock("@/lib/backendWake", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/backendWake")>()),
  waitForBackend: vi.fn(async () => true),
}));

const mapping = (appId: string, source: AppMapping["source"]): AppMapping => ({
  id: 1,
  appId,
  scenarioId: "send-allowance",
  source,
  steps: [],
});

beforeEach(() => {
  vi.mocked(fetchMapping)
    .mockReset()
    .mockImplementation(async (appId) => {
      if (appId === "practice-bank") return mapping(appId, "MANUAL");
      if (appId === "dotori-bank") return mapping(appId, "AI");
      throw new ApiError("not found", 404);
    });
});

describe("/demo", () => {
  it("shows the three apps side by side, each in its own phone frame", async () => {
    render(<DemoPage />);
    await screen.findByRole("region", { name: "연습은행" });

    const frames = document.querySelectorAll("iframe");
    expect([...frames].map((f) => f.getAttribute("src"))).toEqual([
      "/demo/practice-bank",
      "/demo/dotori-bank",
      "/demo/bada-bank",
    ]);
  });

  it("labels each app with where its mapping came from", async () => {
    render(<DemoPage />);
    await screen.findByRole("region", { name: "연습은행" });

    const card = (name: string) => within(screen.getByRole("region", { name }));
    expect(await card("연습은행").findByText("연결표: 수동")).toBeInTheDocument();
    expect(await card("도토리뱅크 (가상)").findByText("연결표: AI")).toBeInTheDocument();
    expect(await card("바다은행 (가상)").findByText("연결표: 없음")).toBeInTheDocument();
  });
});
