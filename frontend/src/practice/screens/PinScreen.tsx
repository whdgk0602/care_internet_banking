import { TRANSFER_PIN } from "../practiceValues";
import { PinEntry } from "./PinEntry";
import { body, screenBox, title } from "./ui";

export function PinScreen({ onSuccess }: { onSuccess: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>이체 비밀번호</h1>
      <p className={body}>연습 이체 비밀번호는 {TRANSFER_PIN}이에요.</p>
      <PinEntry label="이체 비밀번호" guideKey="transfer-pin" expected={TRANSFER_PIN} onSuccess={onSuccess} />
    </div>
  );
}
