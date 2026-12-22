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
import { body, card, primaryButton, screenBox, title } from "./ui";

// Screens of 도토리뱅크 (가상). No data-guide-key anywhere: the guide finds things by role and name.

export function IntroScreen({ onNext }: { onNext: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>본인확인 안내</h1>
      <div className={card}>
        <p className={body}>
          처음 쓰실 때는 신분증으로 본인확인을 해요. 이 가상 은행에서는 건너뛰어요.
        </p>
      </div>
      <button type="button" className={primaryButton} onClick={onNext}>
        시작하기
      </button>
    </div>
  );
}

export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>간편비밀번호 입력</h1>
      <p className={body}>연습 비밀번호는 {LOGIN_PIN}예요.</p>
      <PinEntry label="간편비밀번호" expected={LOGIN_PIN} onSuccess={onSuccess} />
    </div>
  );
}

type Tab = "홈" | "이체" | "내역";
const TABS: Tab[] = ["홈", "이체", "내역"];

export function HomeScreen({ onTransfer }: { onTransfer: () => void }) {
  const [notice, setNotice] = useState(false);

  const onTab = (tab: Tab) => {
    if (tab === "이체") onTransfer();
    else if (tab === "내역") setNotice(true);
  };

  return (
    <div className={screenBox}>
      <h1 className={title}>안녕하세요!</h1>
      <section aria-label="내 도토리 통장" className="rounded-3xl bg-yellow-300 p-5 text-amber-950">
        <p className="text-xl">도토리 통장</p>
        <p className="mt-2 text-4xl font-bold">{formatWon(BALANCE)}</p>
      </section>
      {notice && <p className={body}>이 가상 은행에서는 &apos;이체&apos;만 해볼 수 있어요.</p>}
      <nav aria-label="아래 메뉴" className="fixed inset-x-0 bottom-0 mx-auto grid max-w-md grid-cols-3 gap-2 border-t border-amber-200 bg-white p-3">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-current={tab === "홈" ? "page" : undefined}
            onClick={() => onTab(tab)}
            className={`min-h-14 rounded-2xl text-xl font-bold ${tab === "홈" ? "bg-amber-100 text-amber-900" : "text-stone-800"}`}
          >
            {tab}
          </button>
        ))}
      </nav>
    </div>
  );
}

export function AmountScreen({ recipientName, onNext }: { recipientName: string; onNext: () => void }) {
  const [digits, setDigits] = useState("");

  return (
    <div className={screenBox}>
      <h1 className={title}>얼마를 보낼까요?</h1>
      <PracticeCard recipientName={recipientName} />
      <NumberField
        label="보낼 금액"
        value={digits}
        maxLength={7}
        onChange={(next) => setDigits(next.replace(/^0+/, ""))}
        display={digits ? formatWon(Number(digits)) : <span className="text-xl text-stone-500">금액을 눌러주세요</span>}
      />
      <button type="button" className={primaryButton} disabled={Number(digits) !== AMOUNT} onClick={onNext}>
        다음
      </button>
    </div>
  );
}

const ACCOUNT_DIGITS = digitsOf(ACCOUNT);

/** Account number on top, bank below: the opposite of the practice bank's order. */
export function RecipientScreen({ recipientName, onNext }: { recipientName: string; onNext: () => void }) {
  const [account, setAccount] = useState("");
  const [bank, setBank] = useState<Bank | null>(null);

  return (
    <div className={screenBox}>
      <h1 className={title}>어디로 보낼까요?</h1>
      <PracticeCard recipientName={recipientName} />
      <NumberField
        label="받는 분 계좌번호"
        value={account}
        maxLength={ACCOUNT_DIGITS.length}
        onChange={setAccount}
        display={account ? formatAccount(account) : <span className="text-xl text-stone-500">계좌번호를 눌러주세요</span>}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-bold text-stone-900">은행 고르기</legend>
        <div className="grid grid-cols-3 gap-2">
          {BANKS.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={bank === b}
              onClick={() => setBank(b)}
              className={`min-h-14 rounded-full border-2 text-xl font-bold ${
                bank === b ? "border-amber-800 bg-amber-800 text-white" : "border-amber-200 bg-white text-stone-900"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </fieldset>
      <button
        type="button"
        className={primaryButton}
        disabled={bank !== RECIPIENT_BANK || account !== ACCOUNT_DIGITS}
        onClick={onNext}
      >
        다음
      </button>
    </div>
  );
}

export function ConfirmScreen({ recipientName, onSend }: { recipientName: string; onSend: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>이대로 보낼까요?</h1>
      <dl className={`${card} grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xl text-stone-900`}>
        <dt className="text-stone-600">받는 분</dt>
        <dd className="font-bold">{recipientName}</dd>
        <dt className="text-stone-600">계좌</dt>
        <dd className="font-bold">
          {RECIPIENT_BANK} {ACCOUNT}
        </dd>
        <dt className="text-stone-600">보낼 돈</dt>
        <dd className="font-bold">{formatWon(AMOUNT)}</dd>
      </dl>
      <button type="button" className={primaryButton} onClick={onSend}>
        보내기
      </button>
    </div>
  );
}

export function PinScreen({ onSuccess }: { onSuccess: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>이체 비밀번호 입력</h1>
      <p className={body}>연습 이체 비밀번호는 {TRANSFER_PIN}이에요.</p>
      <PinEntry label="이체 비밀번호" expected={TRANSFER_PIN} onSuccess={onSuccess} />
    </div>
  );
}

export function DoneScreen({ recipientName, onFinish }: { recipientName: string; onFinish: () => void }) {
  return (
    <div className={screenBox}>
      <p aria-hidden="true" className="text-center text-6xl">🌰</p>
      <h1 className={`${title} text-center`}>
        {recipientName}님에게 {formatWon(AMOUNT)}을 보냈어요
      </h1>
      <p className={`${body} text-center`}>남은 돈: {formatWon(BALANCE - AMOUNT)}</p>
      <button type="button" className={primaryButton} onClick={onFinish}>
        확인
      </button>
    </div>
  );
}
