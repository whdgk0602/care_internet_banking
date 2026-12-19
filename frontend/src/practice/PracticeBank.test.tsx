import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PracticeBank } from "./PracticeBank";

const BANNER = "연습용 · 진짜 돈이 아니에요";

async function pressDigits(user: UserEvent, digits: string) {
  for (const d of digits) await user.click(screen.getByRole("button", { name: d }));
}

function keysOnScreen(): string[] {
  return Array.from(document.querySelectorAll("[data-guide-key]")).map((el) => el.getAttribute("data-guide-key")!);
}

/** Walks the whole flow with correct answers, recording which guide keys each screen showed. */
async function walkToDone(user: UserEvent, seen: Set<string>) {
  const note = () => keysOnScreen().forEach((k) => seen.add(k));

  note();
  await user.click(screen.getByRole("button", { name: "다음" })); // intro
  note();
  await pressDigits(user, "1234");
  await screen.findByRole("button", { name: "보내기" }); // home
  note();
  await user.click(screen.getByRole("button", { name: "보내기" }));
  note();
  await user.click(screen.getByRole("button", { name: "새싹은행" }));
  await pressDigits(user, "32101234567");
  await user.click(screen.getByRole("button", { name: "다음" })); // recipient-next
  note();
  await pressDigits(user, "50000");
  await user.click(screen.getByRole("button", { name: "다음" })); // amount-next
  note();
  await user.click(screen.getByRole("button", { name: "보내기" })); // confirm-send
  note();
  await pressDigits(user, "5678");
  await screen.findByText(/보냈어요/);
  note();
}

describe("PracticeBank", () => {
  it("shows the practice banner on every screen", async () => {
    const user = userEvent.setup();
    render(<PracticeBank recipientName="민수" onFinish={() => {}} />);
    const bannerSeen: boolean[] = [];
    const check = () => bannerSeen.push(screen.queryByText(BANNER) !== null);

    check();
    await user.click(screen.getByRole("button", { name: "다음" }));
    check();
    await pressDigits(user, "1234");
    await screen.findByRole("button", { name: "보내기" });
    check();

    expect(bannerSeen).toEqual([true, true, true]);
  });

  it("asks again on a wrong login PIN and lets the right one in", async () => {
    const user = userEvent.setup();
    render(<PracticeBank recipientName="민수" onFinish={() => {}} />);
    await user.click(screen.getByRole("button", { name: "다음" }));
    expect(screen.getByText(/연습 비밀번호는 1234예요/)).toBeInTheDocument();

    await pressDigits(user, "1111");
    expect(await screen.findByText("다시 눌러주세요")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "보내기" })).not.toBeInTheDocument();

    await pressDigits(user, "1234");
    expect(await screen.findByRole("button", { name: "보내기" })).toBeInTheDocument();
  });

  it("keeps the recipient 다음 button disabled until bank and account match the card", async () => {
    const user = userEvent.setup();
    render(<PracticeBank recipientName="민수" onFinish={() => {}} />);
    await user.click(screen.getByRole("button", { name: "다음" }));
    await pressDigits(user, "1234");
    await user.click(await screen.findByRole("button", { name: "보내기" }));

    await user.click(screen.getByRole("button", { name: "새싹은행" }));
    await pressDigits(user, "32101234568");
    expect(screen.getByRole("button", { name: "다음" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "한 칸 지우기" }));
    await pressDigits(user, "7");
    expect(screen.getByRole("button", { name: "다음" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "든든은행" }));
    expect(screen.getByRole("button", { name: "다음" })).toBeDisabled();
  });

  it("shows the practice card on the recipient and amount screens", async () => {
    const user = userEvent.setup();
    render(<PracticeBank recipientName="민수" onFinish={() => {}} />);
    await user.click(screen.getByRole("button", { name: "다음" }));
    await pressDigits(user, "1234");
    await user.click(await screen.findByRole("button", { name: "보내기" }));

    const card = screen.getByRole("region", { name: "연습 카드" });
    expect(within(card).getByText("받는 분: 민수")).toBeInTheDocument();
    expect(within(card).getByText("새싹은행 321-0123-4567")).toBeInTheDocument();
    expect(within(card).getByText("보낼 돈: 50,000원")).toBeInTheDocument();
  });

  it("goes all the way to done with the right answers, exposing every guide key", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<PracticeBank recipientName="민수" onFinish={onFinish} />);
    const seen = new Set<string>();

    await walkToDone(user, seen);

    expect(screen.getByText("민수님에게 50,000원을 보냈어요")).toBeInTheDocument();
    expect(screen.getByText(/1,200,000원/)).toBeInTheDocument();
    for (const key of [
      "intro-next", "login-pin", "home-send", "bank-saessak", "bank-dundeun", "bank-yeonseup",
      "account-input", "recipient-next", "amount-input", "amount-next", "confirm-send", "transfer-pin", "done-ok",
    ]) {
      expect(seen, key).toContain(key);
    }

    await user.click(screen.getByRole("button", { name: "확인" }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("puts the current value on the number input wrapper", async () => {
    const user = userEvent.setup();
    render(<PracticeBank recipientName="민수" onFinish={() => {}} />);
    await user.click(screen.getByRole("button", { name: "다음" }));

    await pressDigits(user, "12");

    expect(document.querySelector('[data-guide-key="login-pin"]')).toHaveAttribute("data-guide-value", "12");
  });

  it("renders the recipient name as text, never as HTML", async () => {
    const user = userEvent.setup();
    const { container } = render(<PracticeBank recipientName="<b>x</b>" onFinish={() => {}} />);
    await user.click(screen.getByRole("button", { name: "다음" }));
    await pressDigits(user, "1234");
    await user.click(await screen.findByRole("button", { name: "보내기" }));

    expect(screen.getByText("받는 분: <b>x</b>")).toBeInTheDocument();
    expect(container.querySelector("b")).toBeNull();
  });
});
