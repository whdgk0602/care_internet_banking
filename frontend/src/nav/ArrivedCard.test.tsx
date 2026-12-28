import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NEULBOM_HAND_ROUTES } from "@/demo/neulbom/handRoutes";
import { ArrivedCard } from "./ArrivedCard";
import type { NavRoute } from "./types";

const route = (key: string) => NEULBOM_HAND_ROUTES.find((r) => r.destination === key) as NavRoute;

describe("ArrivedCard", () => {
  it("shows the arrived card with the route summary", () => {
    render(<ArrivedCard route={route("history")} />);
    expect(screen.getByText("찾았어요! 여기가 입출금내역 화면이에요.")).toBeInTheDocument();
    expect(screen.getByText("다음엔 '조회' → '입출금내역' 순서로 누르면 돼요.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "다른 것 찾아보기" })).toHaveAttribute("href", "/find");
    expect(screen.getByRole("link", { name: "처음으로" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "이체 연습하기" })).not.toBeInTheDocument();
  });

  it("offers the transfer practice after finding the transfer screen", () => {
    render(<ArrivedCard route={route("transfer")} />);
    expect(screen.getByText("찾았어요! 여기가 이체하기 화면이에요.")).toBeInTheDocument();
    expect(screen.getByText("이체 연습은 연습장에서 해 볼 수 있어요.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "이체 연습하기" })).toHaveAttribute("href", "/practice");
  });
});
