import type { ClueKind } from "./types";

/** Bottom tab names that count as the "자주 쓰는 메뉴" row. */
const TAB_NAMES = new Set(["홈", "조회", "이체", "상품", "전체"]);

/** The visible name inside a ref: "@button:메뉴 검색#2" → "메뉴 검색". */
export function nameOf(ref: string): string {
  return ref.replace(/^@[a-z]+:/, "").replace(/#\d+$/, "");
}

/**
 * Which way-finding sign an element is, from its name alone. These signs look alike in most bank
 * apps, so naming them each time teaches something that still works in another app.
 */
export function clueOf(ref: string): ClueKind {
  const name = nameOf(ref).trim();
  if (/닫기|오늘 하루 보지 않기|^[X×✕]$/.test(name)) return "close";
  if (/뒤로/.test(name)) return "back";
  if (/검색/.test(name)) return "search";
  if (/전체메뉴|^메뉴$|≡/.test(name)) return "menu";
  if (TAB_NAMES.has(name)) return "tab";
  return "item";
}

/** True when the last Hangul syllable has a final consonant (받침). Non-Hangul endings count as none. */
function hasFinal(word: string): boolean {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** "내역" → "내역을", "조회" → "조회를". */
export function withObject(word: string): string {
  return word + (hasFinal(word) ? "을" : "를");
}

/** "입출금내역" → "입출금내역이에요", "내 계좌" → "내 계좌예요". */
export function withCopula(word: string): string {
  return word + (hasFinal(word) ? "이에요" : "예요");
}

export function clueText(kind: ClueKind, name: string): string {
  switch (kind) {
    case "menu":
      return "≡ 모양은 '전체 메뉴'예요. 다른 은행 앱에도 있어요.";
    case "search":
      return "돋보기는 '검색'이에요. 메뉴 이름으로 찾을 수 있어요.";
    case "tab":
      return `아래쪽 줄은 자주 쓰는 메뉴예요. ${quotedObject(name)} 눌러요.`;
    case "back":
      return "여기는 다른 화면이에요. 왼쪽 위 ←를 눌러 돌아가요.";
    case "close":
      return "광고예요. X나 '닫기'를 누르면 사라져요.";
    case "item":
      return `${quotedObject(name)} 눌러요.`;
  }
}

/** "'조회'를": the name in quotes, with the particle its last syllable needs. */
function quotedObject(name: string): string {
  return `'${name}'${hasFinal(name) ? "을" : "를"}`;
}
