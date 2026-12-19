import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { takeSnapshot } from "@/guide/locator";
import { NumberField } from "./NumberPad";
import { PinEntry } from "./PinEntry";

describe("NumberField", () => {
  it("is a labelled group, so apps without guide keys can still be pointed at", () => {
    render(<NumberField label="보낼 금액" value="500" maxLength={8} onChange={() => {}} display="500원" />);

    const field = screen.getByRole("group", { name: "보낼 금액" });
    expect(field).toHaveAttribute("data-guide-value", "500");
    expect(field).not.toHaveAttribute("data-guide-key");
    expect(takeSnapshot().elements.map((e) => e.ref)).toEqual(["@field:보낼 금액"]);
  });

  it("keeps the guide key when the app gives one", () => {
    render(<NumberField label="보낼 금액" guideKey="amount-input" value="" maxLength={8} onChange={() => {}} display="" />);

    expect(screen.getByRole("group", { name: "보낼 금액" })).toHaveAttribute("data-guide-key", "amount-input");
  });
});

describe("PinEntry", () => {
  it("passes its label to the field", () => {
    render(<PinEntry label="간편비밀번호" expected="1234" onSuccess={() => {}} />);

    expect(takeSnapshot().elements).toEqual([{ ref: "@field:간편비밀번호", role: "field", name: "간편비밀번호" }]);
  });
});
