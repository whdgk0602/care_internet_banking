import { useState } from "react";
import { ACCOUNT, BANK_KEYS, BANKS, digitsOf, formatAccount, RECIPIENT_BANK, type Bank } from "../practiceValues";
import { NumberField } from "./NumberPad";
import { PracticeCard } from "./PracticeCard";
import { primaryButton, screenBox, title } from "./ui";

const ACCOUNT_DIGITS = digitsOf(ACCOUNT);

export function RecipientScreen({ recipientName, onNext }: { recipientName: string; onNext: () => void }) {
  const [bank, setBank] = useState<Bank | null>(null);
  const [account, setAccount] = useState("");
  const ready = bank === RECIPIENT_BANK && account === ACCOUNT_DIGITS;

  return (
    <div className={screenBox}>
      <h1 className={title}>누구에게 보낼까요?</h1>
      <PracticeCard recipientName={recipientName} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-bold text-stone-900">받는 분 은행</legend>
        <div className="grid grid-cols-3 gap-2">
          {BANKS.map((b) => (
            <button
              key={b}
              type="button"
              data-guide-key={BANK_KEYS[b]}
              aria-pressed={bank === b}
              onClick={() => setBank(b)}
              className={`min-h-14 rounded-2xl border-2 text-xl font-bold ${
                bank === b ? "border-violet-800 bg-violet-800 text-white" : "border-stone-300 bg-white text-stone-900"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </fieldset>

      <NumberField
        label="받는 분 계좌번호"
        guideKey="account-input"
        value={account}
        maxLength={ACCOUNT_DIGITS.length}
        onChange={setAccount}
        display={account ? formatAccount(account) : <span className="text-xl text-stone-500">계좌번호를 눌러주세요</span>}
      />

      <button type="button" data-guide-key="recipient-next" className={primaryButton} disabled={!ready} onClick={onNext}>
        다음
      </button>
    </div>
  );
}
