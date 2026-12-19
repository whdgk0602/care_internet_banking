import { useState } from "react";
import { NumberField } from "@/practice/screens/NumberPad";
import { PinEntry } from "@/practice/screens/PinEntry";
import { PracticeCard } from "@/practice/screens/PracticeCard";
import {
  ACCOUNT,
  AMOUNT,
  BALANCE,
  BANKS,
  digitsOf,
  formatAccount,
  formatWon,
  LOGIN_PIN,
  RECIPIENT_BANK,
  TRANSFER_PIN,
  type Bank,
} from "@/practice/practiceValues";
import { body, primaryButton, screenBox, sectionLabel, title } from "./ui";

// Screens of 바다은행 (가상). No data-guide-key anywhere: the guide finds things by role and name.

export function IntroScreen({ onNext }: { onNext: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>바다은행에 오신 걸 환영해요</h1>
      <p className={body}>원래는 신분증으로 본인확인을 먼저 해요. 이 가상 은행에서는 생략해요.</p>
      <button type="button" className={primaryButton} onClick={onNext}>
        시작하기
      </button>
    </div>
  );
}

export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>간편비밀번호</h1>
      <p className={body}>연습 비밀번호는 {LOGIN_PIN}예요.</p>
      <PinEntry label="간편비밀번호" expected={LOGIN_PIN} onSuccess={onSuccess} />
    </div>
  );
}

const MENU = ["돈 보내기", "통장 보기", "공과금"] as const;

/** A list menu instead of big buttons or tabs. */
export function HomeScreen({ onSend }: { onSend: () => void }) {
  const [notice, setNotice] = useState(false);

  return (
    <div className={screenBox}>
      <h1 className={title}>전체 메뉴</h1>
      <p className="rounded-lg bg-teal-700 p-5 text-white">
        <span className="block text-xl">바다 통장</span>
        <span className="mt-2 block text-4xl font-bold">{formatWon(BALANCE)}</span>
      </p>
      <ul className="divide-y divide-sky-200 overflow-hidden rounded-lg border border-sky-200 bg-white">
        {MENU.map((item) => (
          <li key={item}>
            <button
              type="button"
              onClick={() => (item === "돈 보내기" ? onSend() : setNotice(true))}
              className="flex min-h-16 w-full items-center justify-between px-5 text-left text-xl font-bold text-slate-900"
            >
              {item}
              <span aria-hidden="true" className="text-sky-700">›</span>
            </button>
          </li>
        ))}
      </ul>
      {notice && <p className={body}>이 가상 은행에서는 &apos;돈 보내기&apos;만 해볼 수 있어요.</p>}
    </div>
  );
}

const ACCOUNT_DIGITS = digitsOf(ACCOUNT);

/** Bank, account and amount on one screen, with a single "다음" at the bottom. */
export function SendScreen({ recipientName, onNext }: { recipientName: string; onNext: () => void }) {
  const [bank, setBank] = useState<Bank | null>(null);
  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("");
  const ready = bank === RECIPIENT_BANK && account === ACCOUNT_DIGITS && Number(amount) === AMOUNT;

  return (
    <div className={screenBox}>
      <h1 className={title}>돈 보내기</h1>
      <PracticeCard recipientName={recipientName} />
      <fieldset>
        <legend className={sectionLabel}>받는 은행</legend>
        <div className="flex flex-col divide-y divide-sky-200 overflow-hidden rounded-lg border border-sky-200 bg-white">
          {BANKS.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={bank === b}
              onClick={() => setBank(b)}
              className={`min-h-14 px-5 text-left text-xl font-bold ${bank === b ? "bg-teal-700 text-white" : "text-slate-900"}`}
            >
              {b}
            </button>
          ))}
        </div>
      </fieldset>
      <NumberField
        label="받는 분 계좌번호"
        value={account}
        maxLength={ACCOUNT_DIGITS.length}
        onChange={setAccount}
        display={account ? formatAccount(account) : <span className="text-xl text-slate-500">계좌번호를 눌러주세요</span>}
      />
      <NumberField
        label="보낼 금액"
        value={amount}
        maxLength={7}
        onChange={(next) => setAmount(next.replace(/^0+/, ""))}
        display={amount ? formatWon(Number(amount)) : <span className="text-xl text-slate-500">금액을 눌러주세요</span>}
      />
      <button type="button" className={primaryButton} disabled={!ready} onClick={onNext}>
        다음
      </button>
    </div>
  );
}

export function ConfirmScreen({ recipientName, onSend }: { recipientName: string; onSend: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>보낼 내용을 확인해 주세요</h1>
      <dl className="divide-y divide-sky-200 rounded-lg border border-sky-200 bg-white text-xl text-slate-900">
        {[
          ["받는 분", recipientName],
          ["계좌", `${RECIPIENT_BANK} ${ACCOUNT}`],
          ["보낼 돈", formatWon(AMOUNT)],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-5 py-3">
            <dt className="text-slate-600">{k}</dt>
            <dd className="font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className={primaryButton} onClick={onSend}>
        이대로 보내기
      </button>
    </div>
  );
}

export function PinScreen({ onSuccess }: { onSuccess: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>이체 비밀번호</h1>
      <p className={body}>연습 이체 비밀번호는 {TRANSFER_PIN}이에요.</p>
      <PinEntry label="이체 비밀번호" expected={TRANSFER_PIN} onSuccess={onSuccess} />
    </div>
  );
}

export function DoneScreen({ recipientName, onFinish }: { recipientName: string; onFinish: () => void }) {
  return (
    <div className={screenBox}>
      <p aria-hidden="true" className="text-center text-6xl">🌊</p>
      <h1 className={`${title} text-center`}>
        {recipientName}님에게 {formatWon(AMOUNT)}을 보냈어요
      </h1>
      <p className={`${body} text-center`}>남은 돈: {formatWon(BALANCE - AMOUNT)}</p>
      <button type="button" className={primaryButton} onClick={onFinish}>
        처음으로
      </button>
    </div>
  );
}
