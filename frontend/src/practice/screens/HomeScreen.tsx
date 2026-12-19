import { useState } from "react";
import { BALANCE, formatWon } from "../practiceValues";
import { body, primaryButton, screenBox, secondaryButton, title } from "./ui";

export function HomeScreen({ onSend }: { onSend: () => void }) {
  const [notice, setNotice] = useState(false);
  // Real apps have more than one button; these make "finding 보내기" a real step.
  const showNotice = () => setNotice(true);

  return (
    <div className={screenBox}>
      <h1 className={title}>연습은행</h1>
      <section aria-label="내 통장" className="rounded-3xl bg-violet-800 p-5 text-white">
        <p className="text-xl">연습 통장</p>
        <p className="mt-2 text-4xl font-bold">{formatWon(BALANCE)}</p>
      </section>
      <button type="button" data-guide-key="home-send" className={primaryButton} onClick={onSend}>
        보내기
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className={secondaryButton} onClick={showNotice}>
          거래내역
        </button>
        <button type="button" className={secondaryButton} onClick={showNotice}>
          공과금
        </button>
      </div>
      {notice && <p className={body}>연습에서는 &apos;보내기&apos;만 해볼 수 있어요.</p>}
    </div>
  );
}
