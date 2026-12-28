"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

type RecognitionEvent = { results?: ArrayLike<ArrayLike<{ transcript?: string }>> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
};
type RecognitionClass = new () => Recognition;

/** The browser's own speech recognizer (free; Chrome sends the audio to its maker's servers), if any. */
function recognizerClass(): RecognitionClass | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noSubscribe = () => () => {};
const isSupported = () => recognizerClass() !== null;
/** The server cannot know: "unsupported" there, so the first client render matches it. */
const serverSupported = () => false;

export type SpeechOptions = { onResult?: (text: string) => void; onError?: (error: string) => void };

/** One Korean sentence by voice. The sentence is handed over and kept nowhere else. */
export function useSpeech(options: SpeechOptions = {}) {
  const supported = useSyncExternalStore(noSubscribe, isSupported, serverSupported);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const callbacks = useRef(options);
  useEffect(() => {
    callbacks.current = options;
  });

  const start = useCallback(() => {
    const Recognizer = recognizerClass();
    if (!Recognizer) return;
    const rec = new Recognizer();
    rec.lang = "ko-KR";
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript?.trim() ?? "";
      if (!text) return;
      setResult(text);
      callbacks.current.onResult?.(text);
    };
    rec.onerror = (e) => {
      const code = e.error ?? "error";
      setError(code);
      callbacks.current.onError?.(code);
    };
    rec.onend = () => setListening(false);
    setResult(null);
    setError(null);
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      setError("start-failed");
      callbacks.current.onError?.("start-failed");
    }
  }, []);

  return { supported, listening, start, result, error };
}
