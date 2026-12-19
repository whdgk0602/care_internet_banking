// Fixed practice values. They are printed on screen (practice card, hints): seniors never type their own data.

export const LOGIN_PIN = "1234";
export const TRANSFER_PIN = "5678";
export const RECIPIENT_BANK = "새싹은행";
export const ACCOUNT = "321-0123-4567";
export const AMOUNT = 50000;
export const BALANCE = 1250000;
export const BANKS = ["새싹은행", "든든은행", "연습은행"] as const;
export type Bank = (typeof BANKS)[number];

/** Guide keys of the bank buttons; must match the practice-bank mapping. */
export const BANK_KEYS: Record<Bank, string> = {
  새싹은행: "bank-saessak",
  든든은행: "bank-dundeun",
  연습은행: "bank-yeonseup",
};

/**
 * A full PIN stays on screen this long before the next screen. It shows the user the
 * dots are filled, and lets the guide read the value before the input disappears.
 */
export const PIN_ADVANCE_DELAY_MS = 300;

export const digitsOf = (s: string) => s.replace(/\D/g, "");

export const formatWon = (n: number) => `${n.toLocaleString("ko-KR")}원`;

/** 32101234567 → 321-0123-4567 (as far as typed). */
export function formatAccount(digits: string): string {
  return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7, 11)].filter(Boolean).join("-");
}
