// What 늘봄뱅크 (가상) offers and where each menu goes. Only four places do anything; every other
// menu opens the shared empty screen, so the app is busy to find your way in but is no bank clone.

export type NeulbomScreen =
  | "home"
  | "inquiry"
  | "transfer"
  | "products"
  | "menu"
  | "search"
  | "balance"
  | "history"
  | "bills"
  | "event"
  | "empty";

export const EMPTY_TITLE = "연습용 앱이라 비어 있어요";

/** The h1 of each screen: the screen's identity for capture and for the navigator. */
export const TITLES: Record<NeulbomScreen, string> = {
  home: "홈",
  inquiry: "조회",
  transfer: "이체하기",
  products: "상품",
  menu: "전체메뉴",
  search: "메뉴 검색",
  balance: "내 계좌",
  history: "입출금내역",
  bills: "지로/공과금",
  event: "이벤트",
  empty: EMPTY_TITLE,
};

/** Screens reached from the bottom tabs; they show the tabs and no back button. */
export const TAB_SCREENS: NeulbomScreen[] = ["home", "inquiry", "transfer", "products"];

export const TABS: { name: string; to: NeulbomScreen }[] = [
  { name: "홈", to: "home" },
  { name: "조회", to: "inquiry" },
  { name: "이체", to: "transfer" },
  { name: "상품", to: "products" },
  { name: "전체", to: "menu" },
];

export const QUICK_MENU: { name: string; icon: string; to: NeulbomScreen }[] = [
  { name: "송금", icon: "💸", to: "transfer" },
  { name: "환전", icon: "💱", to: "empty" },
  { name: "적금 가입", icon: "🐷", to: "empty" },
  { name: "대출 상담", icon: "🏠", to: "empty" },
  { name: "카드 신청", icon: "💳", to: "empty" },
  { name: "포인트", icon: "⭐", to: "empty" },
  { name: "공지사항", icon: "📢", to: "empty" },
  { name: "내 쿠폰", icon: "🎟️", to: "empty" },
];

export const INQUIRY_ITEMS = ["내 계좌", "입출금내역", "이체결과 조회", "자동이체 조회"];

export const PRODUCT_ITEMS = ["예금", "적금", "펀드", "대출"];

export const MENU_CATEGORIES: { name: string; items: string[] }[] = [
  { name: "조회", items: ["내 계좌", "입출금내역", "이체결과 조회"] },
  { name: "이체", items: ["이체하기", "자동이체", "해외송금"] },
  { name: "납부", items: ["지로/공과금", "세금 납부", "통신요금"] },
  { name: "상품", items: ["예금 가입", "적금 상품", "펀드 상품"] },
  { name: "대출", items: ["대출 신청", "대출 조회", "대출 상환"] },
  { name: "카드", items: ["카드 발급", "카드 이용내역", "결제일 변경"] },
  { name: "혜택", items: ["이벤트", "포인트 조회", "쿠폰함"] },
  { name: "설정", items: ["알림 설정", "보안 설정", "공지 보기"] },
];

const MENU_TARGETS: Record<string, NeulbomScreen> = {
  "내 계좌": "balance",
  입출금내역: "history",
  이체하기: "transfer",
  "지로/공과금": "bills",
  이벤트: "event",
};

/** Where a menu item (from any list) goes. */
export function menuTarget(name: string): NeulbomScreen {
  return MENU_TARGETS[name] ?? "empty";
}

/** Every menu name the search can find, without repeats. */
export const SEARCHABLE = [...new Set(MENU_CATEGORIES.flatMap((c) => c.items))];
