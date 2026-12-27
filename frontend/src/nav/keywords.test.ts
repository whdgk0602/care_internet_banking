import { describe, expect, it } from "vitest";
import { matchDestination } from "./keywords";

describe("matchDestination", () => {
  it.each([
    ["아들한테 돈 보내고 싶어", "transfer"],
    ["송금", "transfer"],
    ["이체 하려고", "transfer"],
    ["통장에 얼마 있어?", "balance"],
    ["잔액", "balance"],
    ["남은 돈 보고 싶어", "balance"],
    ["거래 내역", "history"],
    ["내가 쓴 거 보여줘", "history"],
    ["돈 들어온 거", "history"],
    ["공과금 낼래", "bills"],
    ["전기요금", "bills"],
    ["관리비", "bills"],
    ["세금 내야 해", "bills"],
  ])("%s → %s", (text, key) => {
    expect(matchDestination(text)).toBe(key);
  });

  it("says many when two destinations match", () => {
    expect(matchDestination("잔액이랑 내역")).toBe("many");
  });

  it("says none when nothing matches", () => {
    expect(matchDestination("안녕")).toBe("none");
    expect(matchDestination("")).toBe("none");
  });
});
