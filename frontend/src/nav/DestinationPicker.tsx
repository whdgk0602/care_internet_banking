"use client";

import { useRef, useState } from "react";
import { classifyDestination } from "@/lib/api";
import { withObject } from "./clues";
import { DESTINATIONS } from "./destinations";
import { matchDestination } from "./keywords";
import type { DestinationKey } from "./types";
import { useSpeech } from "./useSpeech";

export type PickMethod = "button" | "keyword" | "ai";

export const SPEECH_NOTICE = "말한 내용은 음성 인식을 위해 브라우저 회사 서버로 보내져요. 저장하지 않아요.";
export const NOT_UNDERSTOOD_TEXT = "잘 못 알아들었어요. 아래 버튼에서 골라 주세요.";

type Phase =
  | { kind: "idle" }
  | { kind: "thinking" }
  | { kind: "confirm"; key: DestinationKey; method: "keyword" | "ai" }
  | { kind: "unknown" };

const labelOf = (key: DestinationKey) => DESTINATIONS.find((d) => d.key === key)?.label ?? key;

/**
 * "무엇을 하고 싶으세요?": four big buttons, and speaking where the browser can hear. What was said is
 * read by the keyword list first and by the AI only when that finds none or many; either way the
 * person confirms with 예/아니요 before going. Any failure falls back to the buttons.
 */
export function DestinationPicker({ onPick }: { onPick: (key: DestinationKey, method: PickMethod) => void }) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  /** Only the latest sentence counts: an older AI answer arriving late is dropped. */
  const asked = useRef(0);

  const heard = async (text: string) => {
    const ticket = ++asked.current;
    const match = matchDestination(text);
    if (match !== "none" && match !== "many") {
      setPhase({ kind: "confirm", key: match, method: "keyword" });
      return;
    }
    setPhase({ kind: "thinking" });
    const key = await classifyDestination(text);
    if (ticket !== asked.current) return;
    setPhase(key ? { kind: "confirm", key, method: "ai" } : { kind: "unknown" });
  };

  const speech = useSpeech({
    onResult: (text) => void heard(text),
    onError: () => setPhase({ kind: "unknown" }),
  });

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-[30px] font-bold leading-snug text-stone-900">무엇을 하고 싶으세요?</h1>

      {speech.supported && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              asked.current++;
              setPhase({ kind: "idle" });
              speech.start();
            }}
            disabled={speech.listening}
            className="flex min-h-16 items-center justify-center gap-2 rounded-2xl border-2 border-violet-800 bg-white px-4 text-2xl font-bold text-violet-800 disabled:opacity-60"
          >
            🎤 {speech.listening ? "듣고 있어요… 말씀해 주세요" : "말로 하기"}
          </button>
          <p className="text-base text-stone-600">{SPEECH_NOTICE}</p>
        </div>
      )}

      <div aria-live="polite">
        {phase.kind === "thinking" && <p className="text-xl text-stone-700">무슨 말씀인지 알아보고 있어요…</p>}
        {phase.kind === "unknown" && <p className="text-xl font-bold text-amber-800">{NOT_UNDERSTOOD_TEXT}</p>}
        {phase.kind === "confirm" && (
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-violet-300 bg-violet-50 p-4">
            <p className="text-2xl font-bold text-stone-900">{withObject(labelOf(phase.key))} 하실 건가요?</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => onPick(phase.key, phase.method)}
                className="min-h-14 flex-1 rounded-2xl bg-violet-800 text-2xl font-bold text-white"
              >
                예
              </button>
              <button
                type="button"
                onClick={() => setPhase({ kind: "idle" })}
                className="min-h-14 flex-1 rounded-2xl border-2 border-stone-400 bg-white text-2xl font-bold text-stone-800"
              >
                아니요
              </button>
            </div>
          </div>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-3">
        {DESTINATIONS.map((d) => (
          <li key={d.key}>
            <button
              type="button"
              onClick={() => onPick(d.key, "button")}
              className="flex min-h-20 w-full items-center gap-4 rounded-2xl border-2 border-stone-300 bg-white px-5 text-left text-2xl font-bold text-stone-900"
            >
              <span aria-hidden="true" className="text-3xl">
                {d.emoji}
              </span>
              {d.label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
