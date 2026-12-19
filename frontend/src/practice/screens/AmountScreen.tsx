import { useState } from "react";
import { AMOUNT, formatWon } from "../practiceValues";
import { NumberField } from "./NumberPad";
import { PracticeCard } from "./PracticeCard";
import { primaryButton, screenBox, title } from "./ui";

export function AmountScreen({ recipientName, onNext }: { recipientName: string; onNext: () => void }) {
  const [digits, setDigits] = useState("");
  const ready = Number(digits) === AMOUNT;

  return (
    <div className={screenBox}>
      <h1 className={title}>얼마를 보낼까요?</h1>
      <PracticeCard recipientName={recipientName} />
      <NumberField
        label="보낼 금액"
        guideKey="amount-input"
        value={digits}
        maxLength={7}
        onChange={(next) => setDigits(next.replace(/^0+/, ""))}
        display={digits ? formatWon(Number(digits)) : <span className="text-xl text-stone-500">금액을 눌러주세요</span>}
      />
      <button type="button" data-guide-key="amount-next" className={primaryButton} disabled={!ready} onClick={onNext}>
        다음
      </button>
    </div>
  );
}
