import type { Destination } from "./types";

/** The four places menu finding can take a person, in button order. Same keys and order as the server. */
export const DESTINATIONS: Destination[] = [
  { key: "transfer", label: "돈 보내기", emoji: "💸", description: "다른 사람 계좌로 돈을 보내는 화면" },
  { key: "balance", label: "잔액 보기", emoji: "💰", description: "내 계좌에 돈이 얼마 있는지 보는 화면" },
  { key: "history", label: "거래내역 보기", emoji: "📄", description: "돈이 들어오고 나간 기록을 보는 화면" },
  { key: "bills", label: "공과금 내기", emoji: "🧾", description: "전기·수도·관리비 같은 공과금을 내는 화면" },
];
