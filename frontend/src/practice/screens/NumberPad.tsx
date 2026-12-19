import type { ReactNode } from "react";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const key = "min-h-16 rounded-2xl bg-white text-3xl font-bold text-stone-900 shadow-sm active:bg-stone-200";

export function NumberPad({ onDigit, onBackspace }: { onDigit: (d: string) => void; onBackspace: () => void }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {DIGITS.map((d) => (
        <button key={d} type="button" className={key} onClick={() => onDigit(d)}>
          {d}
        </button>
      ))}
      <span />
      <button type="button" className={key} onClick={() => onDigit("0")}>
        0
      </button>
      <button type="button" aria-label="한 칸 지우기" className={key} onClick={onBackspace}>
        ←
      </button>
    </div>
  );
}

/**
 * Display + number pad in one element that carries the guide key and the current value.
 * The guide treats taps anywhere inside it as typing, not as mistakes.
 */
export function NumberField({
  guideKey,
  value,
  maxLength,
  onChange,
  display,
}: {
  guideKey: string;
  value: string;
  maxLength: number;
  onChange: (next: string) => void;
  display: ReactNode;
}) {
  return (
    <div data-guide-key={guideKey} data-guide-value={value} className="flex flex-col gap-4 rounded-3xl bg-stone-100 p-4">
      <div aria-live="polite" className="flex min-h-16 items-center justify-center rounded-2xl bg-white px-3 text-3xl font-bold text-stone-900">
        {display}
      </div>
      <NumberPad
        onDigit={(d) => value.length < maxLength && onChange(value + d)}
        onBackspace={() => onChange(value.slice(0, -1))}
      />
    </div>
  );
}
