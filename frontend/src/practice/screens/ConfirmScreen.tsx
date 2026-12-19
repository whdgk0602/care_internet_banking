import { ACCOUNT, AMOUNT, formatWon, RECIPIENT_BANK } from "../practiceValues";
import { primaryButton, screenBox, title } from "./ui";

export function ConfirmScreen({ recipientName, onSend }: { recipientName: string; onSend: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>
        {recipientName}님({RECIPIENT_BANK} {ACCOUNT})에게 {formatWon(AMOUNT)}을 보낼까요?
      </h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl bg-white p-4 text-xl text-stone-900">
        <dt className="text-stone-600">받는 분</dt>
        <dd className="font-bold">{recipientName}</dd>
        <dt className="text-stone-600">계좌</dt>
        <dd className="font-bold">
          {RECIPIENT_BANK} {ACCOUNT}
        </dd>
        <dt className="text-stone-600">보낼 돈</dt>
        <dd className="font-bold">{formatWon(AMOUNT)}</dd>
      </dl>
      <button type="button" data-guide-key="confirm-send" className={primaryButton} onClick={onSend}>
        보내기
      </button>
    </div>
  );
}
