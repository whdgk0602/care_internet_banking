import { describe, expect, it } from "vitest";
import { parseInviteName } from "./inviteName";

describe("parseInviteName", () => {
  it.each<[string | null, string]>([
    ["민수", "민수"],
    ["  Minsu ", "Minsu"],
    ["가나다라마바사아자차", "가나다라마바사아자차"],
    ["가나다라마바사아자차카", "손주"],
    ["<b>민수</b>", "손주"],
    ["민수😀", "손주"],
    ["", "손주"],
    [null, "손주"],
    ["민 수", "손주"],
    ["minsu123", "손주"],
  ])("parseInviteName(%j) → %s", (raw, expected) => {
    expect(parseInviteName(raw)).toBe(expected);
  });
});
