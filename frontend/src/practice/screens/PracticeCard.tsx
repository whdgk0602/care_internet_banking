import { ACCOUNT, AMOUNT, formatWon, RECIPIENT_BANK } from "../practiceValues";

/** The note a grandchild would write down: everything needed to send, so nothing personal is typed. */
export function PracticeCard({ recipientName }: { recipientName: string }) {
  return (
    <section
      aria-label="연습 카드"
      className="rounded-2xl border-2 border-dashed border-violet-400 bg-violet-50 p-4 text-xl leading-relaxed text-stone-900"
    >
      <p className="mb-1 text-lg font-bold text-violet-900">연습 카드</p>
      <p>받는 분: {recipientName}</p>
      <p>
        {RECIPIENT_BANK} {ACCOUNT}
      </p>
      <p>보낼 돈: {formatWon(AMOUNT)}</p>
    </section>
  );
}
