import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchNavMapping } from "@/lib/api";
import { NEULBOM_HAND_ROUTES } from "@/demo/neulbom/handRoutes";
import { FindRoute, NAV_NOT_READY_TEXT } from "./FindRoute";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchNavMapping: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(fetchNavMapping).mockReset();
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
});
