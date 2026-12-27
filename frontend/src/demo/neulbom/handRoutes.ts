import type { NavRoute } from "@/nav/types";

/**
 * Hand-made routes for 늘봄뱅크 (가상): the shortest way from home to each destination, as a person
 * would draw it. Tests walk them, and the AI-made routes are compared against them.
 */
export const NEULBOM_HAND_ROUTES: NavRoute[] = [
  { destination: "transfer", targetScreen: "이체하기", steps: [{ screen: "홈", elementRef: "@button:이체" }] },
  { destination: "balance", targetScreen: "내 계좌", steps: [{ screen: "홈", elementRef: "@button:내 계좌 보기" }] },
  {
    destination: "history",
    targetScreen: "입출금내역",
    steps: [
      { screen: "홈", elementRef: "@button:조회" },
      { screen: "조회", elementRef: "@button:입출금내역" },
    ],
  },
  {
    destination: "bills",
    targetScreen: "지로/공과금",
    steps: [
      { screen: "홈", elementRef: "@button:전체메뉴" },
      { screen: "전체메뉴", elementRef: "@button:지로/공과금" },
    ],
  },
];
