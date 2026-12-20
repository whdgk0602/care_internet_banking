import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { GuideProvider, useGuideState } from "./GuideProvider";
import { createGuideMachine } from "./guideMachine";
import type { ResolvedStep } from "./resolveSteps";
import type { GuideMode } from "./types";

function step(
  key: string,
  text: string,
  completion: ResolvedStep["intent"]["completion"] = { type: "tap" },
): ResolvedStep {
  return {
    intent: { key, guideText: text, moneyCritical: false, completion },
    screen: "s",
    elementKey: key,
    submitElementKey: null,
    stage: 0,
    confidence: null,
  };
}

function makeMachine(mode: GuideMode = "guide", steps?: ResolvedStep[]) {
  const machine = createGuideMachine({
    steps: steps ?? [step("start", "시작 버튼을 눌러요"), step("send", "보내기 버튼을 눌러요")],
    mode,
    emit: () => {},
  });
  const onTap = vi.spyOn(machine, "onTap");
  const onValue = vi.spyOn(machine, "onValue");
  return { machine, onTap, onValue };
}

/** A tiny two-screen app: the second screen's button only exists after "start" is pressed. */
function TwoScreenApp({ onOther = () => {} }: { onOther?: () => void }) {
  const [screenName, setScreenName] = useState<"first" | "second">("first");
  return (
    <div>
      {screenName === "first" ? (
        <button data-guide-key="start" onClick={() => setScreenName("second")}>
          시작
        </button>
      ) : (
        <button data-guide-key="send">보내기</button>
      )}
      <button data-guide-key="other" onClick={onOther}>
        다른 버튼
      </button>
      <p>그냥 글자</p>
    </div>
  );
}

describe("GuideProvider", () => {
  it("shows the first step's bubble in guide mode", () => {
    const { machine } = makeMachine();
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
      </GuideProvider>,
    );

    expect(screen.getByText("시작 버튼을 눌러요")).toBeInTheDocument();
  });

  it("passes the tapped key to the machine and moves to the next bubble", () => {
    const { machine, onTap } = makeMachine();
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
      </GuideProvider>,
    );

    fireEvent.click(screen.getByText("시작"));

    expect(onTap).toHaveBeenCalledWith("start");
    expect(screen.getByText("보내기 버튼을 눌러요")).toBeInTheDocument();
  });

  it("draws no bubble until the next target exists, then shows it", async () => {
    const { machine } = makeMachine("guide", [step("start", "시작 버튼을 눌러요"), step("late", "늦게 나온 버튼")]);
    function LateApp() {
      const [shown, setShown] = useState(false);
      return (
        <div>
          <button data-guide-key="start">시작</button>
          {shown && <button data-guide-key="late">늦게</button>}
          <button data-guide-ui="" onClick={() => setShown(true)}>
            나타내기
          </button>
        </div>
      );
    }
    render(
      <GuideProvider machine={machine}>
        <LateApp />
      </GuideProvider>,
    );

    fireEvent.click(screen.getByText("시작"));
    expect(screen.queryByText("늦게 나온 버튼")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("나타내기"));
    expect(await screen.findByText("늦게 나온 버튼")).toBeInTheDocument();
  });

  it("turns an overlay click into a wrong tap", () => {
    const { machine, onTap } = makeMachine();
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
      </GuideProvider>,
    );

    fireEvent.click(screen.getAllByTestId("guide-overlay")[0]);

    expect(onTap).toHaveBeenCalledWith(null);
    expect(machine.state().index).toBe(0);
  });

  it("blocks a non-target button in guide mode and records it as a wrong tap", () => {
    const { machine, onTap } = makeMachine();
    const onOther = vi.fn();
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp onOther={onOther} />
      </GuideProvider>,
    );

    fireEvent.click(screen.getByText("다른 버튼"));

    expect(onOther).not.toHaveBeenCalled();
    expect(onTap).toHaveBeenCalledWith("other");
  });

  it("ignores clicks on empty space and inside the guide UI", () => {
    const { machine, onTap } = makeMachine();
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
      </GuideProvider>,
    );

    fireEvent.click(screen.getByText("그냥 글자"));
    fireEvent.click(screen.getByRole("button", { name: "다시 보기" }));

    expect(onTap).not.toHaveBeenCalled();
  });

  it("hides the bubble in solo mode until help is asked for", () => {
    const { machine } = makeMachine("solo");
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
      </GuideProvider>,
    );
    expect(screen.queryByText("시작 버튼을 눌러요")).not.toBeInTheDocument();
    expect(screen.queryAllByTestId("guide-overlay")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "도와주세요" }));

    expect(screen.getByText("시작 버튼을 눌러요")).toBeInTheDocument();
  });

  it("lets a solo user go back to guide mode", () => {
    const { machine } = makeMachine("solo");
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
      </GuideProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "가이드로 돌아가기" }));

    expect(machine.state().mode).toBe("guide");
    expect(screen.getByText("시작 버튼을 눌러요")).toBeInTheDocument();
  });

  it("reads data-guide-value after a click and reports it to the machine", async () => {
    const { machine, onValue } = makeMachine("guide", [
      step("pin", "비밀번호 5678을 눌러요", { type: "value", expected: "5678" }),
    ]);
    function PinPad() {
      const [pin, setPin] = useState("567");
      return (
        <div data-guide-key="pin" data-guide-value={pin}>
          <button onClick={() => setPin((p) => p + "8")}>8</button>
        </div>
      );
    }
    render(
      <GuideProvider machine={machine}>
        <PinPad />
      </GuideProvider>,
    );

    fireEvent.click(screen.getByText("8"));

    await waitFor(() => expect(onValue).toHaveBeenCalledWith("pin", "5678"));
    expect(machine.state().completed).toBe(true);
  });

  it("reads the last digit before the screen moves on, even when frames are slow", async () => {
    // Found in the browser demo: a PIN screen leaves 300ms after the 4th digit, and a slow or
    // throttled device can draw the next frame later than that. The value must not wait for a frame.
    const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 0); // frames never come
    const { machine } = makeMachine("guide", [
      step("pin", "비밀번호 5678을 눌러요", { type: "value", expected: "5678" }),
    ]);
    function PinPad() {
      const [pin, setPin] = useState("567");
      return (
        <div data-guide-key="pin" data-guide-value={pin}>
          <button onClick={() => setPin((p) => p + "8")}>8</button>
        </div>
      );
    }
    render(
      <GuideProvider machine={machine}>
        <PinPad />
      </GuideProvider>,
    );

    try {
      fireEvent.click(screen.getByText("8"));
      await waitFor(() => expect(machine.state().completed).toBe(true));
    } finally {
      raf.mockRestore();
    }
  });

  it("reads an input's value on input events", async () => {
    const { machine, onValue } = makeMachine("guide", [
      step("amount", "금액을 넣어요", { type: "value", expected: "50000" }),
    ]);
    render(
      <GuideProvider machine={machine}>
        <input data-guide-key="amount" aria-label="금액" defaultValue="" />
      </GuideProvider>,
    );

    fireEvent.input(screen.getByLabelText("금액"), { target: { value: "50,000" } });

    await waitFor(() => expect(onValue).toHaveBeenCalledWith("amount", "50,000"));
  });

  it("reads a value that was filled in before its step began (any order within a stage)", async () => {
    const { machine } = makeMachine("solo", [
      step("bank", "은행을 골라요"),
      { ...step("account", "계좌번호를 눌러요", { type: "value", expected: "123" }), submitElementKey: "next" },
    ]);
    function Form() {
      const [account, setAccount] = useState("");
      return (
        <div>
          <button data-guide-key="bank">은행</button>
          <div data-guide-key="account" data-guide-value={account}>
            <button onClick={() => setAccount("123")}>계좌 채우기</button>
          </div>
          <button data-guide-key="next">다음</button>
        </div>
      );
    }
    render(
      <GuideProvider machine={machine}>
        <Form />
      </GuideProvider>,
    );

    fireEvent.click(screen.getByText("계좌 채우기")); // account first, while the current step is still "bank"
    fireEvent.click(screen.getByText("은행"));

    await waitFor(() => expect(machine.state().highlightKey).toBe("next"));
    fireEvent.click(screen.getByText("다음"));
    expect(machine.state().completed).toBe(true);
  });

  it("tells the user to press the submit button, by its label, once the value matches", async () => {
    const { machine } = makeMachine("guide", [
      { ...step("amount", "금액을 넣어요", { type: "value", expected: "5" }), submitElementKey: "go" },
    ]);
    function Amount() {
      const [v, setV] = useState("");
      return (
        <div>
          <div data-guide-key="amount" data-guide-value={v}>
            <button onClick={() => setV("5")}>5</button>
          </div>
          <button data-guide-key="go">다음</button>
        </div>
      );
    }
    render(
      <GuideProvider machine={machine}>
        <Amount />
      </GuideProvider>,
    );
    expect(screen.getByText("금액을 넣어요")).toBeInTheDocument();

    fireEvent.click(screen.getByText("5"));

    expect(await screen.findByText("잘 넣었어요! 이제 '다음'을 눌러요.")).toBeInTheDocument();
  });

  it("marks the target with a ring when a solo user asks for help", () => {
    const { machine } = makeMachine("solo");
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
      </GuideProvider>,
    );
    expect(screen.queryByTestId("guide-ring")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "도와주세요" }));

    expect(screen.getByTestId("guide-ring")).toBeInTheDocument();
    expect(screen.queryAllByTestId("guide-overlay")).toHaveLength(0);
  });

  it("offers a way out when the guided element never appears", () => {
    // Review finding M1: with a bad mapping the full overlay used to block the screen forever.
    vi.useFakeTimers();
    try {
      const { machine } = makeMachine("guide", [step("ghost", "없는 버튼을 눌러요")]);
      render(
        <GuideProvider machine={machine}>
          <button>다른 버튼</button>
        </GuideProvider>,
      );
      expect(screen.queryByRole("button", { name: "가이드 없이 계속하기" })).not.toBeInTheDocument();

      act(() => vi.advanceTimersByTime(5000));
      fireEvent.click(screen.getByRole("button", { name: "가이드 없이 계속하기" }));

      expect(machine.state().mode).toBe("solo");
      expect(screen.queryAllByTestId("guide-overlay")).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("exposes the machine state through useGuideState", () => {
    const { machine } = makeMachine();
    function Probe() {
      return <span>단계 {useGuideState().index}</span>;
    }
    render(
      <GuideProvider machine={machine}>
        <TwoScreenApp />
        <Probe />
      </GuideProvider>,
    );

    act(() => machine.onTap("start"));

    expect(screen.getByText("단계 1")).toBeInTheDocument();
  });
});

describe("GuideProvider: money-step hand-off", () => {
  it("tells the person to ask family or staff, without dimming or blocking the screen", () => {
    const onPin = vi.fn();
    const pinStep: ResolvedStep = {
      ...step("pin", "비밀번호를 눌러요"),
      intent: { key: "pin", guideText: "비밀번호를 눌러요", moneyCritical: true, completion: { type: "tap" } },
      confidence: 0.4,
    };
    const machine = createGuideMachine({ steps: [pinStep], mode: "guide", emit: () => {} });
    render(
      <GuideProvider machine={machine}>
        <button data-guide-key="pin">비밀번호</button>
        <button onClick={onPin}>다른 버튼</button>
      </GuideProvider>,
    );

    expect(screen.getByText("이 단계는 안내가 확실하지 않아요. 가족이나 상담원에게 물어보세요.")).toBeInTheDocument();
    expect(screen.queryAllByTestId("guide-overlay")).toHaveLength(0);
    expect(screen.queryByTestId("guide-ring")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "다른 버튼" }));
    expect(onPin).toHaveBeenCalledTimes(1);
  });
});

describe("GuideProvider: disabled submit button (review M2)", () => {
  it("keeps the step's own guide text while the submit button is disabled", async () => {
    const machine = createGuideMachine({
      steps: [{ ...step("acct", "계좌번호를 눌러요", { type: "value", expected: "321" }), submitElementKey: "next" }],
      mode: "guide",
      emit: () => {},
    });
    render(
      <GuideProvider machine={machine}>
        <div data-guide-key="acct" data-guide-value="321" />
        <button data-guide-key="next" disabled>
          다음
        </button>
      </GuideProvider>,
    );

    act(() => machine.onValue("acct", "321"));

    await waitFor(() => expect(screen.getByText("계좌번호를 눌러요")).toBeInTheDocument());
    expect(screen.queryByText(/잘 넣었어요/)).not.toBeInTheDocument();
  });
});

describe("GuideProvider: apps without guide keys", () => {
  it("knows which step element was tapped through semantic locators", () => {
    const emitted: string[] = [];
    const onSend = vi.fn();
    const machine = createGuideMachine({
      steps: [
        { ...step("@button:시작", "시작을 눌러요"), intent: { ...step("x", "시작을 눌러요").intent, key: "start" } },
        { ...step("@button:보내기", "보내기를 눌러요"), intent: { ...step("x", "보내기를 눌러요").intent, key: "send" } },
      ],
      mode: "guide",
      emit: (type) => emitted.push(type),
    });
    render(
      <GuideProvider machine={machine}>
        <button>
          <span>시작</span>
        </button>
        <button onClick={onSend}>보내기</button>
        <button>내역</button>
      </GuideProvider>,
    );

    fireEvent.click(screen.getByText("시작")); // a tap on the label inside the button
    expect(machine.state().index).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "내역" }));
    expect(emitted.filter((t) => t === "wrong_tap")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(machine.state().completed).toBe(true);
  });
});

describe("GuideProvider: submit tapped right after the last digit", () => {
  it("reads the value on the spot instead of blocking a fast submit tap", () => {
    const onNext = vi.fn();
    const machine = createGuideMachine({
      steps: [
        { ...step("amount", "금액을 눌러요", { type: "value", expected: "500" }), submitElementKey: "next" },
        step("done", "확인을 눌러요"),
      ],
      mode: "guide",
      emit: () => {},
    });
    render(
      <GuideProvider machine={machine}>
        <div data-guide-key="amount" data-guide-value="500" />
        <button data-guide-key="next" onClick={onNext}>
          다음
        </button>
      </GuideProvider>,
    );

    // No frame has passed since the value appeared: the guide has not read it yet.
    fireEvent.click(screen.getByRole("button", { name: "다음" }));

    expect(onNext).toHaveBeenCalledTimes(1);
    expect(machine.state().index).toBe(1);
  });
});
