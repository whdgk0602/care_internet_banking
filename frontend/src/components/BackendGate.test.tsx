import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WAKE_DEADLINE_MS, WAKING_NOTICE_AFTER_MS } from "@/lib/backendWake";
import { BackendGate } from "./BackendGate";

let healthy = false;

beforeEach(() => {
  healthy = false;
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => (healthy ? new Response('{"status":"ok"}', { status: 200 }) : new Response(null, { status: 503 }))),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("BackendGate", () => {
  it("shows the children once the backend answers", async () => {
    healthy = true;
    render(<BackendGate><p>연습 화면</p></BackendGate>);
    await advance(0);
    expect(screen.getByText("연습 화면")).toBeInTheDocument();
  });

  it("does not render the children before the backend answers", async () => {
    render(<BackendGate><p>연습 화면</p></BackendGate>);
    await advance(10_000);
    expect(screen.queryByText("연습 화면")).not.toBeInTheDocument();
    expect(screen.getByText("준비하고 있어요…", { exact: false })).toBeInTheDocument();
  });

  it("says the server is waking only after 3 seconds", async () => {
    render(<BackendGate><p>연습 화면</p></BackendGate>);
    await advance(WAKING_NOTICE_AFTER_MS - 1);
    expect(screen.queryByText("서버를 깨우는 중이에요")).not.toBeInTheDocument();
    await advance(1);
    expect(screen.getByRole("status")).toHaveTextContent("서버를 깨우는 중이에요");
    expect(
      screen.getByText("처음 여실 때는 1분쯤 걸릴 수 있어요. 창을 닫지 말고 기다려 주세요."),
    ).toBeInTheDocument();
  });

  it("announces the failure with a reason in the same status region", async () => {
    render(<BackendGate><p>연습 화면</p></BackendGate>);
    await advance(WAKE_DEADLINE_MS + 5_000);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("잠시 후 다시 열어주세요");
    expect(status).toHaveTextContent("서버가 아직 깨어나는 중이에요. 다시 시도를 눌러 주세요.");
  });

  it("offers a retry after the deadline, and retry waits again", async () => {
    render(<BackendGate><p>연습 화면</p></BackendGate>);
    await advance(WAKE_DEADLINE_MS + 5_000);
    expect(screen.getByText("잠시 후 다시 열어주세요")).toBeInTheDocument();
    healthy = true;
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("button", { name: "다시 시도" }));
    await advance(0);
    expect(screen.getByText("연습 화면")).toBeInTheDocument();
  });
});
