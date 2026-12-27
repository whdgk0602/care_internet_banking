import { describe, expect, it } from "vitest";
import { clueOf, clueText, withObject, withCopula } from "./clues";

describe("clueOf", () => {
  it.each([
    ["@button:전체메뉴", "menu"],
    ["@button:메뉴", "menu"],
    ["@button:메뉴 검색", "search"],
    ["@button:검색", "search"],
    ["@button:뒤로 가기", "back"],
    ["@button:닫기", "close"],
    ["@button:오늘 하루 보지 않기", "close"],
    ["@button:X", "close"],
    ["@button:홈", "tab"],
    ["@button:조회", "tab"],
    ["@button:전체", "tab"],
    ["@button:입출금내역", "item"],
    ["@link:내 계좌#2", "item"],
  ] as const)("%s is a %s clue", (ref, kind) => {
    expect(clueOf(ref)).toBe(kind);
  });
});

describe("clueText", () => {
  it("names the menu sign and says other apps have it too", () => {
    expect(clueText("menu", "전체메뉴")).toBe("≡ 모양은 '전체 메뉴'예요. 다른 은행 앱에도 있어요.");
  });

  it("explains the way back and the close button", () => {
    expect(clueText("back", "뒤로 가기")).toBe("여기는 다른 화면이에요. 왼쪽 위 ←를 눌러 돌아가요.");
    expect(clueText("close", "닫기")).toBe("광고예요. X나 '닫기'를 누르면 사라져요.");
  });

  it("uses the right object particle for the element name", () => {
    expect(clueText("item", "입출금내역")).toBe("'입출금내역'을 눌러요.");
    expect(clueText("item", "지로/공과금")).toBe("'지로/공과금'을 눌러요.");
    expect(clueText("tab", "조회")).toBe("아래쪽 줄은 자주 쓰는 메뉴예요. '조회'를 눌러요.");
  });
});

describe("Korean particles", () => {
  it("picks 을/를 and 이에요/예요 by the last syllable", () => {
    expect(withObject("내역")).toBe("내역을");
    expect(withObject("조회")).toBe("조회를");
    expect(withCopula("입출금내역")).toBe("입출금내역이에요");
    expect(withCopula("내 계좌")).toBe("내 계좌예요");
    expect(withCopula("ABC")).toBe("ABC예요");
  });
});
