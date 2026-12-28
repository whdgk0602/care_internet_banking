import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { FreshOnNavigate } from "./FreshOnNavigate";

let bfcacheId = "first";
vi.mock("next/navigation", () => ({ useRouter: () => ({ bfcacheId }) }));

function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{`눌림 ${n}`}</button>;
}

describe("FreshOnNavigate", () => {
  it("starts over on a new visit and keeps state on back/forward", () => {
    bfcacheId = "first";
    const { rerender } = render(<FreshOnNavigate><Counter /></FreshOnNavigate>);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("눌림 1");

    rerender(<FreshOnNavigate><Counter /></FreshOnNavigate>); // back/forward: same id
    expect(screen.getByRole("button")).toHaveTextContent("눌림 1");

    bfcacheId = "second"; // picked the same destination again: a fresh push
    rerender(<FreshOnNavigate><Counter /></FreshOnNavigate>);
    expect(screen.getByRole("button")).toHaveTextContent("눌림 0");
  });
});
