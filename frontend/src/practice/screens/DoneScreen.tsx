import { AMOUNT, BALANCE, formatWon } from "../practiceValues";
import { body, primaryButton, screenBox, title } from "./ui";

export function DoneScreen({ recipientName, onFinish }: { recipientName: string; onFinish: () => void }) {
  return (
    <div className={screenBox}>
      <p aria-hidden="true" className="text-center text-6xl">✓</p>
      <h1 className={`${title} text-center`}>
        {recipientName}님에게 {formatWon(AMOUNT)}을 보냈어요
      </h1>
      <p className={`${body} text-center`}>남은 돈: {formatWon(BALANCE - AMOUNT)}</p>
      <button type="button" data-guide-key="done-ok" className={primaryButton} onClick={onFinish}>
        확인
      </button>
    </div>
  );
}
