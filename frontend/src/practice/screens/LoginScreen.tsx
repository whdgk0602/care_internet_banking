import { LOGIN_PIN } from "../practiceValues";
import { PinEntry } from "./PinEntry";
import { body, screenBox, title } from "./ui";

export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>비밀번호로 들어가기</h1>
      <p className={body}>연습 비밀번호는 {LOGIN_PIN}예요.</p>
      <PinEntry label="간편비밀번호" guideKey="login-pin" expected={LOGIN_PIN} onSuccess={onSuccess} />
    </div>
  );
}
