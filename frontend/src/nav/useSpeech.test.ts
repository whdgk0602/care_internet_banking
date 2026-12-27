import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSpeech } from "./useSpeech";

type Handler = ((e: unknown) => void) | null;

class FakeRecognition {
  static last: FakeRecognition | null = null;
  lang = "";
  interimResults = true;
  maxAlternatives = 0;
  continuous = true;
  onresult: Handler = null;
  onerror: Handler = null;
  onend: Handler = null;
  start = vi.fn();
  constructor() {
    FakeRecognition.last = this;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeRecognition.last = null;
});

describe("useSpeech", () => {
  it("is unsupported without a speech recognizer and start does nothing", () => {
    const { result } = renderHook(() => useSpeech());
    expect(result.current.supported).toBe(false);
    act(() => result.current.start());
    expect(result.current.listening).toBe(false);
  });

  it("listens for one Korean sentence and hands it over", () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    const onResult = vi.fn();
    const { result } = renderHook(() => useSpeech({ onResult }));
    expect(result.current.supported).toBe(true);

    act(() => result.current.start());
    const rec = FakeRecognition.last!;
    expect(rec.lang).toBe("ko-KR");
    expect(rec.continuous).toBe(false);
    expect(rec.interimResults).toBe(false);
    expect(rec.start).toHaveBeenCalled();
    expect(result.current.listening).toBe(true);

    act(() => {
      rec.onresult?.({ results: [[{ transcript: " 잔액 보여줘 " }]] });
      rec.onend?.({});
    });
    expect(result.current.result).toBe("잔액 보여줘");
    expect(onResult).toHaveBeenCalledWith("잔액 보여줘");
    expect(result.current.listening).toBe(false);
  });

  it("reports an error and stops listening", () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    const onError = vi.fn();
    const { result } = renderHook(() => useSpeech({ onError }));
    act(() => result.current.start());
    act(() => {
      FakeRecognition.last!.onerror?.({ error: "no-speech" });
      FakeRecognition.last!.onend?.({});
    });
    expect(result.current.error).toBe("no-speech");
    expect(onError).toHaveBeenCalledWith("no-speech");
    expect(result.current.listening).toBe(false);
  });
});
