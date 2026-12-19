import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InviteForm } from "./InviteForm";

describe("InviteForm", () => {
  it("builds a practice link with the encoded name", async () => {
    const user = userEvent.setup();
    render(<InviteForm />);

    await user.type(screen.getByLabelText("받는 분 이름"), "민수");

    const link = screen.getByTestId("invite-link");
    expect(link.textContent).toContain("/practice?name=%EB%AF%BC%EC%88%98");
    expect(screen.getByRole("button", { name: "링크 복사" })).toBeInTheDocument();
    expect(screen.getByText(/할머니·할아버지께 이 링크를 카톡으로 보내주세요/)).toBeInTheDocument();
  });

  it("explains the rule and shows no link for a name it cannot use", async () => {
    const user = userEvent.setup();
    render(<InviteForm />);

    await user.type(screen.getByLabelText("받는 분 이름"), "민수😀");

    expect(screen.getByText("한글이나 영문 10자까지 넣을 수 있어요")).toBeInTheDocument();
    expect(screen.queryByTestId("invite-link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "링크 복사" })).not.toBeInTheDocument();
  });
});
