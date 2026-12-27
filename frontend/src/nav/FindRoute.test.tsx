import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchNavMapping, postEventsOnExit } from "@/lib/api";
import { NEULBOM_HAND_ROUTES } from "@/demo/neulbom/handRoutes";
import { FindRoute, NAV_NOT_READY_TEXT } from "./FindRoute";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchNavMapping: vi.fn(),
  postEvents: vi.fn(async () => {}),
  postEventsOnExit: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(fetchNavMapping).mockReset();
  vi.mocked(postEventsOnExit).mockClear();
});

describe("FindRoute", () => {
  it("find page shows not-ready when no mapping is approved", async () => {
    vi.mocked(fetchNavMapping).mockRejectedValue(new ApiError("none", 404));
    render(<FindRoute destination="bills" />);
    expect(await screen.findByText(NAV_NOT_READY_TEXT)).toBeInTheDocument();
    expect(NAV_NOT_READY_TEXT).toBe("아직 길 안내가 준비되지 않았어요");
    expect(screen.getByText("늘봄뱅크 (가상)")).toBeInTheDocument();
    expect(fetchNavMapping).toHaveBeenCalledWith("neulbom-bank");
  });

  it("guides along the approved route of the chosen destination", async () => {
    vi.mocked(fetchNavMapping).mockResolvedValue({ id: 1, appId: "neulbom-bank", routes: NEULBOM_HAND_ROUTES, source: "AI" });
    render(<FindRoute destination="bills" />);
    expect(await screen.findByText(/공과금 내기/)).toBeInTheDocument();
    expect(screen.getByText("늘봄뱅크 (가상)")).toBeInTheDocument();
  });

  it("says not-ready when the approved mapping has no route for it", async () => {
    vi.mocked(fetchNavMapping).mockResolvedValue({ id: 1, appId: "neulbom-bank", routes: [], source: "AI" });
    render(<FindRoute destination="bills" />);
    expect(await screen.findByText(NAV_NOT_READY_TEXT)).toBeInTheDocument();
  });

  it("records how the destination was picked and an abandoned run on leaving", async () => {
    vi.mocked(fetchNavMapping).mockResolvedValue({ id: 1, appId: "neulbom-bank", routes: NEULBOM_HAND_ROUTES, source: "AI" });
    const { unmount } = render(<FindRoute destination="bills" method="keyword" />);
    await waitFor(() => expect(screen.getByTestId("nav-bubble")).toBeInTheDocument());

    unmount();

    expect(postEventsOnExit).toHaveBeenCalledTimes(1);
    const [events] = vi.mocked(postEventsOnExit).mock.calls[0];
    expect(events.map((e) => [e.type, e.detail])).toEqual([
      ["nav_started", "keyword"],
      ["nav_abandoned", undefined],
    ]);
    expect(events[0]).toMatchObject({ scenarioId: "find-menu", appId: "neulbom-bank", intentKey: "bills", mode: "guide" });
  });
});
