import { body, primaryButton, screenBox, title } from "./ui";

export function IntroScreen({ onNext }: { onNext: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>본인 확인</h1>
      <p className={body}>
        진짜 은행 앱에서는 처음에 신분증을 찍어 본인 확인을 해요. 연습에서는 넘어갈게요.
      </p>
      <div aria-hidden="true" className="flex h-40 items-center justify-center rounded-2xl border-2 border-dashed border-stone-400 text-xl text-stone-500">
        신분증 촬영 화면 (연습에선 생략)
      </div>
      <button type="button" data-guide-key="intro-next" className={primaryButton} onClick={onNext}>
        다음
      </button>
    </div>
  );
}
