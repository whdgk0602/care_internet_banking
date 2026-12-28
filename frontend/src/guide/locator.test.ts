import { afterEach, describe, expect, it } from "vitest";
import { findGuideElement } from "./guideContext";
import { locate, refOf, sanitizeText, takeSnapshot } from "./locator";

function mount(html: string) {
  document.body.innerHTML = html;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("sanitizeText", () => {
  it("masks runs of three or more digits, keeping separators inside the run", () => {
    expect(sanitizeText("잔액 1,250,000원")).toBe("잔액 #원");
    expect(sanitizeText("321-0123-4567")).toBe("#");
  });

  it("keeps short numbers that carry no account or balance", () => {
    expect(sanitizeText("1")).toBe("1");
    expect(sanitizeText("2단계")).toBe("2단계");
  });

  it("collapses whitespace and caps the length at 40", () => {
    expect(sanitizeText("  받는   분\n 고르기 ")).toBe("받는 분 고르기");
    expect(sanitizeText("가".repeat(50))).toHaveLength(40);
  });
});

describe("takeSnapshot", () => {
  it("lists buttons, value fields and inputs by role and name, skipping the number pad inside a field", () => {
    mount(`
      <button>보내기</button>
      <div aria-label="받는 분 계좌번호" data-guide-value="">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button>${d}</button>`).join("")}
      </div>
      <input placeholder="이름" />
    `);

    expect(takeSnapshot().elements.map((e) => e.ref)).toEqual([
      "@button:보내기",
      "@field:받는 분 계좌번호",
      "@textbox:이름",
    ]);
  });

  it("names an input by its label and a link by its text", () => {
    mount(`<label for="memo">받는 분에게 표시</label><input id="memo" /><a href="/x">내역 보기</a>`);

    expect(takeSnapshot().elements.map((e) => [e.ref, e.role, e.name])).toEqual([
      ["@textbox:받는 분에게 표시", "textbox", "받는 분에게 표시"],
      ["@link:내역 보기", "link", "내역 보기"],
    ]);
  });

  it("tells two buttons with the same name apart, and locate finds the same one", () => {
    mount(`<button id="a">다음</button><button id="b">다음</button>`);

    expect(takeSnapshot().elements.map((e) => e.ref)).toEqual(["@button:다음", "@button:다음#2"]);
    expect(locate("@button:다음#2")?.id).toBe("b");
    expect(locate("@button:다음")?.id).toBe("a");
  });

  it("names a button by its visible text without decorative aria-hidden marks, like a screen reader", () => {
    mount(`<button>돈 보내기<span aria-hidden="true">›</span></button>`);

    expect(takeSnapshot().elements.map((e) => e.ref)).toEqual(["@button:돈 보내기"]);
    expect(locate("@button:돈 보내기")?.tagName).toBe("BUTTON");
  });

  it("leaves out the guide's own UI and hidden elements", () => {
    mount(`
      <div data-guide-ui=""><button>다시 보기</button></div>
      <button hidden>숨김</button>
      <div aria-hidden="true"><button>가림</button></div>
      <button>확인</button>
    `);

    expect(takeSnapshot().elements.map((e) => e.ref)).toEqual(["@button:확인"]);
  });

  it("keeps the app's own guide key for scoring, only when there is one", () => {
    mount(`<button data-guide-key="home-send">이체</button><button>내역</button>`);

    expect(takeSnapshot().elements).toEqual([
      { ref: "@button:이체", role: "button", name: "이체", guideKey: "home-send" },
      { ref: "@button:내역", role: "button", name: "내역" },
    ]);
  });

  it("takes the screen title from the first h1, else the first h2", () => {
    mount(`<h2>보낼 금액</h2><h1>도토리뱅크 (가상)</h1>`);
    expect(takeSnapshot().title).toBe("도토리뱅크 (가상)");

    mount(`<h2>보낼 금액</h2>`);
    expect(takeSnapshot().title).toBe("보낼 금액");

    mount(`<button>확인</button>`);
    expect(takeSnapshot().title).toBe("");
  });

  it("never carries balances, account numbers or typed values", () => {
    mount(`
      <h1>잔액 1,250,000원</h1>
      <button>잔액 1,250,000원</button>
      <div aria-label="보낼 금액" data-guide-value="50000"><span>50,000원</span></div>
      <input aria-label="계좌" value="32101234567" />
    `);

    expect(JSON.stringify(takeSnapshot())).not.toMatch(/\d{3,}/);
  });
});

describe("popups", () => {
  it("marks a snapshot taken under a modal dialog as popup, titled by the dialog", () => {
    mount(`<h1>홈</h1><button>전체메뉴</button>
      <div role="dialog" aria-modal="true"><h2>이벤트 안내</h2><button aria-label="닫기">X</button></div>`);
    const snap = takeSnapshot();
    expect(snap.popup).toBe(true);
    expect(snap.title).toBe("이벤트 안내");
    expect(snap.elements.map((e) => e.ref)).toEqual(["@button:전체메뉴", "@button:닫기"]);
  });

  it("leaves popup out when no modal dialog is showing", () => {
    mount(`<h1>홈</h1><button>전체메뉴</button><div role="dialog" aria-modal="true" hidden><h2>숨김</h2></div>`);
    const snap = takeSnapshot();
    expect(snap).toEqual({ title: "홈", elements: [{ ref: "@button:전체메뉴", role: "button", name: "전체메뉴" }] });
  });
});

describe("refOf", () => {
  it("returns the same ref takeSnapshot gives, for a tap inside the element", () => {
    mount(`<h1>메뉴</h1><button>조회</button><button>조회</button><button aria-label="전체메뉴"><span>≡</span></button>`);
    const [, second] = document.querySelectorAll("button");
    expect(refOf(second)).toBe("@button:조회#2");
    expect(refOf(document.querySelector("span")!)).toBe("@button:전체메뉴");
  });

  it("is null for a tap on no element or on the guide's own UI", () => {
    mount(`<h1>메뉴</h1><p>글</p><div data-guide-ui=""><button>다시 보기</button></div>`);
    expect(refOf(document.querySelector("p")!)).toBeNull();
    expect(refOf(document.querySelector("button")!)).toBeNull();
  });
});

describe("findGuideElement", () => {
  it("finds an element by semantic locator or by data-guide-key", () => {
    mount(`<button>보내기</button><button data-guide-key="send">이체</button>`);

    expect(findGuideElement("@button:보내기")?.textContent).toBe("보내기");
    expect(findGuideElement("send")?.textContent).toBe("이체");
    expect(findGuideElement("@button:없음")).toBeNull();
  });
});

describe("pages kept hidden by the router", () => {
  // Next keeps recently visited pages mounted under display:none; they are not on screen.
  const hiddenPage = `
    <div style="display: none !important">
      <section><h1>홈</h1><button>뒤로 가기</button>
        <div role="dialog" aria-modal="true"><h2>이벤트 안내</h2><button>닫기</button></div>
      </section>
    </div>`;

  it("ignores a hidden page's dialog and buttons", () => {
    document.body.innerHTML = `${hiddenPage}<main><h1>상품</h1><button>홈</button></main>`;
    const snapshot = takeSnapshot();
    expect(snapshot.popup).toBeUndefined();
    expect(snapshot.title).toBe("상품");
    expect(snapshot.elements.map((e) => e.ref)).toEqual(["@button:홈"]);
    expect(locate("@button:뒤로 가기")).toBeNull();
    expect(locate("@button:닫기")).toBeNull();
  });
});
