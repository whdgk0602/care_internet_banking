import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { classifyDestination } from "@/lib/api";
import { DestinationPicker, NOT_UNDERSTOOD_TEXT, SPEECH_NOTICE } from "./DestinationPicker";
import { useSpeech } from "./useSpeech";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  classifyDestination: vi.fn(),
}));
vi.mock("./useSpeech", () => ({ useSpeech: vi.fn() }));

let heard: ((text: string) => void) | undefined;
let failed: ((error: string) => void) | undefined;

function speech(supported: boolean) {
  vi.mocked(useSpeech).mockImplementation((options) => {
    heard = options?.onResult;
    failed = options?.onError;
    return { supported, listening: false, start: vi.fn(), result: null, error: null };
  });
}

async function say(text: string) {
  await act(async () => {
    heard?.(text);
  });
}

beforeEach(() => {
  vi.mocked(classifyDestination).mockReset();
  heard = undefined;
  failed = undefined;
});

describe("DestinationPicker", () => {
  it("shows four big buttons and picks by button at once", () => {
    speech(false);
    const onPick = vi.fn();
    render(<DestinationPicker onPick={onPick} />);
    expect(screen.getByRole("heading", { name: "무엇을 하고 싶으세요?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /공과금 내기/ }));
    expect(onPick).toHaveBeenCalledWith("bills", "button");
  });

  it("hides the mic when speech is unsupported", () => {
    speech(false);
    render(<DestinationPicker onPick={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /말로 하기/ })).not.toBeInTheDocument();
    expect(screen.queryByText(SPEECH_NOTICE)).not.toBeInTheDocument();
  });

  it("shows the mic with the notice when speech is supported", () => {
    speech(true);
    render(<DestinationPicker onPick={vi.fn()} />);
    expect(screen.getByRole("button", { name: /말로 하기/ })).toBeInTheDocument();
    expect(screen.getByText(SPEECH_NOTICE)).toBeInTheDocument();
  });

  it("asks to confirm before going", async () => {
    speech(true);
    const onPick = vi.fn();
    render(<DestinationPicker onPick={onPick} />);
    await say("남은 돈 보고 싶어");

    expect(screen.getByText("잔액 보기를 하실 건가요?")).toBeInTheDocument();
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "아니요" }));
    expect(screen.queryByText("잔액 보기를 하실 건가요?")).not.toBeInTheDocument();
    expect(onPick).not.toHaveBeenCalled();

    await say("잔액");
    fireEvent.click(screen.getByRole("button", { name: "예" }));
    expect(onPick).toHaveBeenCalledWith("balance", "keyword");
  });

  it("uses AI only when keywords give none or many", async () => {
    speech(true);
    const onPick = vi.fn();
    vi.mocked(classifyDestination).mockResolvedValue("history");
    render(<DestinationPicker onPick={onPick} />);

    await say("공과금");
    expect(classifyDestination).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "아니요" }));

    await say("잔액이랑 내역");
    expect(classifyDestination).toHaveBeenCalledWith("잔액이랑 내역");
    fireEvent.click(await screen.findByRole("button", { name: "예" }));
    expect(onPick).toHaveBeenCalledWith("history", "ai");
  });

  it("falls back to the buttons when nothing matched and AI has no answer", async () => {
    speech(true);
    vi.mocked(classifyDestination).mockResolvedValue(null);
    render(<DestinationPicker onPick={vi.fn()} />);
    await say("음 그러니까");
    expect(await screen.findByText(NOT_UNDERSTOOD_TEXT)).toBeInTheDocument();
    expect(NOT_UNDERSTOOD_TEXT).toBe("잘 못 알아들었어요. 아래 버튼에서 골라 주세요.");
    expect(screen.getByRole("button", { name: /돈 보내기/ })).toBeInTheDocument();
  });

  it("falls back to the buttons when speech fails", async () => {
    speech(true);
    render(<DestinationPicker onPick={vi.fn()} />);
    await act(async () => failed?.("no-speech"));
    expect(screen.getByText(NOT_UNDERSTOOD_TEXT)).toBeInTheDocument();
  });
});
