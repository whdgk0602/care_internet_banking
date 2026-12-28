import type { DestinationKey } from "./types";

/**
 * Words people use for each destination, compared with spaces taken out ("남은 돈" = "남은돈").
 * The first and fastest way to read what someone said; the AI is only asked when this finds none or many.
 */
const KEYWORDS: Record<DestinationKey, string[]> = {
  transfer: ["보내", "송금", "이체", "부치"],
  balance: ["얼마", "잔액", "잔고", "남은돈"],
  history: ["내역", "쓴거", "들어온", "나간"],
  bills: ["공과금", "전기", "관리비", "세금", "수도", "가스"],
};

export function matchDestination(text: string): DestinationKey | "none" | "many" {
  const squeezed = text.replace(/\s+/g, "");
  const hits = (Object.keys(KEYWORDS) as DestinationKey[]).filter((key) => KEYWORDS[key].some((w) => squeezed.includes(w)));
  if (hits.length === 0) return "none";
  return hits.length === 1 ? hits[0] : "many";
}
