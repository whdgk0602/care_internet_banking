import { useEffect, useState } from "react";
import { PIN_ADVANCE_DELAY_MS } from "../practiceValues";
import { NumberField } from "./NumberPad";

const PIN_LENGTH = 4;

/** Four-digit PIN that moves on by itself when right, and asks again (never locks) when wrong. */
export function PinEntry({
  label,
  guideKey,
  expected,
  onSuccess,
}: {
  label: string;
  guideKey?: string;
  expected: string;
  onSuccess: () => void;
}) {
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    if (pin.length < PIN_LENGTH) return;
    const timer = setTimeout(() => {
      if (pin === expected) {
        onSuccess();
      } else {
        setWrong(true);
        setPin("");
      }
    }, PIN_ADVANCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pin, expected, onSuccess]);

  const dots = Array.from({ length: PIN_LENGTH }, (_, i) => (
    <span
      key={i}
      aria-hidden="true"
      className={`mx-2 inline-block h-6 w-6 rounded-full ${i < pin.length ? "bg-violet-800" : "border-2 border-stone-400"}`}
    />
  ));

  return (
    <div className="flex flex-col gap-3">
      <p aria-live="assertive" className="min-h-8 text-center text-xl font-bold text-red-700">
        {wrong ? "다시 눌러주세요" : ""}
      </p>
      <NumberField
        label={label}
        guideKey={guideKey}
        value={pin}
        maxLength={PIN_LENGTH}
        onChange={(next) => {
          setWrong(false);
          setPin(next);
        }}
        display={
          <span role="img" aria-label={`${pin.length}자리 눌렀어요`}>
            {dots}
          </span>
        }
      />
    </div>
  );
}
