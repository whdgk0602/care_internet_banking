import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "@/lib/api";
import { WakeBackend } from "./WakeBackend";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("WakeBackend", () => {
  it("pings health once on mount and renders nothing", () => {
    const fn = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fn);
    const { container } = render(<WakeBackend />);
    expect(container).toBeEmptyDOMElement();
    expect(fn).toHaveBeenCalledTimes(1);
    expect((fn.mock.calls[0] as unknown[])[0]).toBe(`${API_BASE_URL}/api/health`);
  });
});
