import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScreenSnapshot } from "@/guide/locator";
import { ADMIN_TOKEN_KEY, putScreens } from "@/lib/adminApi";
import { ApiError } from "@/lib/api";
import { CAPTURE_SETTLE_MS, CaptureRecorder } from "./CaptureRecorder";

vi.mock("@/lib/adminApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/adminApi")>()),
  putScreens: vi.fn(),
}));

function ScreenA({ balance }: { balance: string }) {
  return (
    <div>
      <h1>홈</h1>
      <p>{balance}</p>
      <button type="button">이체</button>
    </div>
  );
}

function ScreenB() {
  return (
    <div>
      <h1>얼마를 보낼까요?</h1>
      <button type="button">다음</button>
    </div>
  );
}

/** A two-screen app: 이체 goes forward, 뒤로 comes back, 광고 닫기 changes nothing on screen. */
function TwoScreens() {
  const [at, setAt] = useState<"a" | "b">("a");
  return at === "a" ? (
    <div>
      <h1>홈</h1>
      <button type="button" onClick={() => setAt("b")}>
        이체
      </button>
      <button type="button">아무것도 안 함</button>
    </div>
  ) : (
    <div>
      <h1>얼마를 보낼까요?</h1>
      <button type="button" onClick={() => setAt("a")}>
        뒤로
      </button>
    </div>
  );
}

/** Lets the screen-change observer (a microtask) see the last change, then waits out the settle time. */
const settle = async () => {
  await act(async () => {});
  await act(() => vi.advanceTimersByTime(CAPTURE_SETTLE_MS));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(putScreens).mockReset();
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CaptureRecorder", () => {
  it("records each new screen once, ignores re-renders, and sends them with the token", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "dev-admin");
    vi.mocked(putScreens).mockResolvedValue({ count: 2 });
    const { rerender } = render(
      <>
        <CaptureRecorder appId="dotori-bank" />
        <ScreenA balance="1,250,000원" />
      </>,
    );
    await settle();
    expect(screen.getByText("수집한 화면 1개")).toBeInTheDocument();

    rerender(
      <>
        <CaptureRecorder appId="dotori-bank" />
        <ScreenA balance="1,200,000원" />
      </>,
    );
    await settle();
    expect(screen.getByText("수집한 화면 1개")).toBeInTheDocument();

    rerender(
      <>
        <CaptureRecorder appId="dotori-bank" />
        <ScreenB />
      </>,
    );
    await settle();
    expect(screen.getByText("수집한 화면 2개")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    });

    expect(putScreens).toHaveBeenCalledTimes(1);
    const [appId, screens, token] = vi.mocked(putScreens).mock.calls[0] as [string, ScreenSnapshot[], string];
    expect(appId).toBe("dotori-bank");
    expect(token).toBe("dev-admin");
    expect(screens).toEqual([
      { title: "홈", elements: [{ ref: "@button:이체", role: "button", name: "이체" }] },
      { title: "얼마를 보낼까요?", elements: [{ ref: "@button:다음", role: "button", name: "다음" }] },
    ]);
    expect(screen.getByText("2개 화면을 보냈어요")).toBeInTheDocument();
  });

  it("keeps two screens with the same buttons but different titles (an intro and a done screen)", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "dev-admin");
    const Screen = ({ title }: { title: string }) => (
      <div>
        <h1>{title}</h1>
        <button type="button">확인</button>
      </div>
    );
    const { rerender } = render(
      <>
        <CaptureRecorder appId="x" />
        <Screen title="환영해요" />
      </>,
    );
    await settle();
    rerender(
      <>
        <CaptureRecorder appId="x" />
        <Screen title="다 보냈어요" />
      </>,
    );
    await act(async () => {}); // let the observer see the title change before the clock moves
    await settle();

    expect(screen.getByText("수집한 화면 2개")).toBeInTheDocument();
  });

  it("asks for the admin token first and records nothing without it", async () => {
    render(
      <>
        <CaptureRecorder appId="dotori-bank" />
        <ScreenA balance="1,250,000원" />
      </>,
    );
    await settle();

    expect(screen.getByText("관리자 화면에서 토큰을 먼저 넣어 주세요")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/admin/metrics");
    expect(screen.queryByText(/수집한 화면/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "보내기" })).not.toBeInTheDocument();
  });

  it("says to check the token when the server answers 401", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "wrong");
    vi.mocked(putScreens).mockRejectedValue(new ApiError("unauthorized", 401));
    render(
      <>
        <CaptureRecorder appId="dotori-bank" />
        <ScreenB />
      </>,
    );
    await settle();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    });

    expect(screen.getByText("토큰을 확인해 주세요")).toBeInTheDocument();
  });

  it("starts over on 다시 수집", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "dev-admin");
    render(
      <>
        <CaptureRecorder appId="dotori-bank" />
        <ScreenB />
      </>,
    );
    await settle();
    expect(screen.getByText("수집한 화면 1개")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "다시 수집" }));
    expect(screen.getByText("수집한 화면 0개")).toBeInTheDocument();
    await settle();
    expect(screen.getByText("수집한 화면 1개")).toBeInTheDocument();
  });

  it("renders the same HTML on the server whether or not a token is stored, so hydration matches", () => {
    const withoutToken = renderToString(<CaptureRecorder appId="dotori-bank" />);
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "dev-admin");
    const withToken = renderToString(<CaptureRecorder appId="dotori-bank" />);

    expect(withToken).toBe(withoutToken);
  });
});

describe("CaptureRecorder links between screens", () => {
  async function capture() {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "dev-admin");
    vi.mocked(putScreens).mockResolvedValue({ count: 2 });
    render(
      <>
        <CaptureRecorder appId="neulbom-bank" />
        <TwoScreens />
      </>,
    );
    await settle();
  }

  async function sendAndGetTransitions() {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    });
    return vi.mocked(putScreens).mock.calls[0][3];
  }

  it("records which element led from one screen to the next, and back to a seen screen", async () => {
    await capture();
    fireEvent.click(screen.getByRole("button", { name: "이체" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
    await settle();
    expect(screen.getByText("수집한 화면 2개")).toBeInTheDocument();
    expect(await sendAndGetTransitions()).toEqual([
      { from: 0, elementRef: "@button:이체", to: 1 },
      { from: 1, elementRef: "@button:뒤로", to: 0 },
    ]);
  });

  it("a tap that changes nothing records no link", async () => {
    await capture();
    fireEvent.click(screen.getByRole("button", { name: "아무것도 안 함" }));
    await settle();
    expect(await sendAndGetTransitions()).toEqual([]);
  });

  it("drops a tap made before the screen it was on was recorded, instead of a link the server rejects", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "dev-admin");
    vi.mocked(putScreens).mockResolvedValue({ count: 2 });
    function ThreeScreens() {
      const [at, setAt] = useState(0);
      const titles = ["홈", "전체메뉴", "입출금내역"];
      return (
        <div>
          <h1>{titles[at]}</h1>
          {at === 0 && <button type="button" onClick={() => setAt(1)}>전체메뉴</button>}
          {at === 1 && <button type="button" onClick={() => setAt(2)}>입출금내역</button>}
          {at === 2 && <button type="button">조회하기</button>}
        </div>
      );
    }
    render(
      <>
        <CaptureRecorder appId="neulbom-bank" />
        <ThreeScreens />
      </>,
    );
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "전체메뉴" }));
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: "입출금내역" })); // within the settle time
    await settle();
    const links = (await sendAndGetTransitions()) ?? [];
    expect(links).not.toContainEqual(expect.objectContaining({ from: 0, elementRef: "@button:입출금내역" }));
  });

  it("records the same link once", async () => {
    await capture();
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole("button", { name: "이체" }));
      await settle();
      fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
      await settle();
    }
    expect(await sendAndGetTransitions()).toHaveLength(2);
  });

  it("counts a popup and the screen under it as two screens", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, "dev-admin");
    vi.mocked(putScreens).mockResolvedValue({ count: 2 });
    function WithPopup() {
      const [open, setOpen] = useState(true);
      return (
        <div>
          <h1>홈</h1>
          {open && (
            <div role="dialog" aria-modal="true">
              <h2>홈</h2>
              <button type="button" aria-label="닫기" onClick={() => setOpen(false)} />
            </div>
          )}
        </div>
      );
    }
    render(
      <>
        <CaptureRecorder appId="neulbom-bank" />
        <WithPopup />
        <button type="button">다른 버튼</button>
      </>,
    );
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await settle();
    expect(screen.getByText("수집한 화면 2개")).toBeInTheDocument();
    expect(await sendAndGetTransitions()).toEqual([{ from: 0, elementRef: "@button:닫기", to: 1 }]);
  });
});
