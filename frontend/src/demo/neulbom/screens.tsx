import { useState } from "react";
import { BALANCE, formatWon } from "@/practice/practiceValues";
import {
  EMPTY_TITLE,
  INQUIRY_ITEMS,
  MENU_CATEGORIES,
  PRODUCT_ITEMS,
  QUICK_MENU,
  SEARCHABLE,
  TABS,
  TITLES,
  menuTarget,
  type NeulbomScreen,
} from "./menu";
import { body, card, iconButton, listButton, primaryButton, screenBox, title } from "./ui";

// Screens of 늘봄뱅크 (가상). No data-guide-key anywhere: the navigator finds things by role and name.

type Go = (to: NeulbomScreen) => void;

export function BackBar({ onBack, heading }: { onBack: () => void; heading: string }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="뒤로 가기" className={iconButton} onClick={onBack}>
        <span aria-hidden="true">←</span>
      </button>
      <h1 className={title}>{heading}</h1>
    </div>
  );
}

export function EventPopup({ onClose, onDetail }: { onClose: () => void; onDetail: () => void }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50">
      <div role="dialog" aria-modal="true" aria-labelledby="neulbom-event-title" className="w-full max-w-md rounded-t-3xl bg-white p-6">
        <div className="flex items-start justify-between">
          <h2 id="neulbom-event-title" className={title}>
            이벤트 안내
          </h2>
          <button type="button" aria-label="닫기" className={iconButton} onClick={onClose}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <p className={`${body} mt-3`}>봄맞이 이벤트! 지금 참여하면 늘봄 포인트를 드려요.</p>
        <div className="mt-5 flex flex-col gap-3">
          <button type="button" className={primaryButton} onClick={onDetail}>
            자세히 보기
          </button>
          <button type="button" className="min-h-14 text-xl text-stone-600 underline" onClick={onClose}>
            오늘 하루 보지 않기
          </button>
        </div>
      </div>
    </div>
  );
}

const ADS = [
  { text: "늘봄 적금, 연 최고 금리 혜택", color: "bg-lime-200" },
  { text: "해외여행 전 환전 수수료 우대", color: "bg-sky-200" },
  { text: "친구 초대하고 커피 쿠폰 받기", color: "bg-amber-200" },
];

export function HomeScreen({ go }: { go: Go }) {
  const [ad, setAd] = useState(0);
  return (
    <div className={screenBox}>
      <div className="flex items-center justify-between">
        <h1 className="sr-only">홈</h1>
        <p className="text-2xl font-bold text-emerald-800">안녕하세요</p>
        <div className="flex">
          <button type="button" aria-label="메뉴 검색" className={iconButton} onClick={() => go("search")}>
            <span aria-hidden="true">🔍</span>
          </button>
          <button type="button" aria-label="전체메뉴" className={iconButton} onClick={() => go("menu")}>
            <span aria-hidden="true">≡</span>
          </button>
        </div>
      </div>

      <section aria-label="광고" className={`rounded-2xl p-5 ${ADS[ad].color}`}>
        <button type="button" className="w-full text-left text-xl font-bold text-stone-900" onClick={() => go("event")}>
          {ADS[ad].text}
        </button>
        <div className="mt-3 flex items-center justify-between text-lg text-stone-700">
          <button type="button" aria-label="이전 광고" className="min-h-12 px-3" onClick={() => setAd((ad + ADS.length - 1) % ADS.length)}>
            <span aria-hidden="true">‹</span>
          </button>
          <span aria-hidden="true">
            {ad + 1} / {ADS.length}
          </span>
          <button type="button" aria-label="다음 광고" className="min-h-12 px-3" onClick={() => setAd((ad + 1) % ADS.length)}>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </section>

      <button type="button" aria-label="내 계좌 보기" className="rounded-2xl bg-emerald-700 p-5 text-left text-white" onClick={() => go("balance")}>
        <span className="block text-xl">늘봄 입출금통장</span>
        <span className="mt-2 block text-4xl font-bold">{formatWon(BALANCE)}</span>
      </button>

      <section aria-label="자주 쓰는 메뉴" className="grid grid-cols-4 gap-2">
        {QUICK_MENU.map((item) => (
          <button
            key={item.name}
            type="button"
            className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl bg-white text-lg text-stone-800"
            onClick={() => go(item.to)}
          >
            <span aria-hidden="true" className="text-2xl">
              {item.icon}
            </span>
            {item.name}
          </button>
        ))}
      </section>
    </div>
  );
}

export function TabBar({ current, go }: { current: NeulbomScreen; go: Go }) {
  return (
    <nav aria-label="하단 메뉴" className="fixed inset-x-0 bottom-0 z-10 mx-auto grid max-w-md grid-cols-5 border-t border-emerald-100 bg-white p-2">
      {TABS.map((tab) => (
        <button
          key={tab.name}
          type="button"
          aria-current={tab.to === current ? "page" : undefined}
          className={`min-h-14 rounded-lg text-xl ${tab.to === current ? "bg-emerald-100 font-bold text-emerald-900" : "text-stone-600"}`}
          onClick={() => go(tab.to)}
        >
          {tab.name}
        </button>
      ))}
    </nav>
  );
}

function MenuList({ items, go }: { items: string[]; go: Go }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((name) => (
        <li key={name}>
          <button type="button" className={listButton} onClick={() => go(menuTarget(name))}>
            {name}
            <span aria-hidden="true">›</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function InquiryScreen({ go }: { go: Go }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>조회</h1>
      <MenuList items={INQUIRY_ITEMS} go={go} />
    </div>
  );
}

export function ProductsScreen({ go }: { go: Go }) {
  return (
    <div className={screenBox}>
      <h1 className={title}>상품</h1>
      <p className={body}>나에게 맞는 상품을 찾아보세요.</p>
      <MenuList items={PRODUCT_ITEMS} go={go} />
    </div>
  );
}

export function TransferScreen() {
  const [notice, setNotice] = useState(false);
  return (
    <div className={screenBox}>
      <h1 className={title}>이체하기</h1>
      <label className="flex flex-col gap-2 text-xl text-stone-800">
        받는 분 계좌
        <input inputMode="numeric" className="min-h-14 rounded-xl border border-stone-300 bg-white px-4 text-2xl" />
      </label>
      <button type="button" className={primaryButton} onClick={() => setNotice(true)}>
        다음
      </button>
      {notice && <p className={body}>이체 연습은 연습장에서 해 볼 수 있어요.</p>}
    </div>
  );
}

export function MenuScreen({ go, onBack }: { go: Go; onBack: () => void }) {
  return (
    <div className={screenBox}>
      <BackBar onBack={onBack} heading={TITLES.menu} />
      <button type="button" aria-label="메뉴 검색" className={`${listButton} text-stone-500`} onClick={() => go("search")}>
        메뉴 이름으로 찾기
        <span aria-hidden="true">🔍</span>
      </button>
      {MENU_CATEGORIES.map((category) => (
        <section key={category.name} aria-labelledby={`menu-${category.name}`} className="flex flex-col gap-2">
          <h2 id={`menu-${category.name}`} className="text-xl font-bold text-emerald-800">
            {category.name}
          </h2>
          <MenuList items={category.items} go={go} />
        </section>
      ))}
    </div>
  );
}

export function SearchScreen({ go, onBack }: { go: Go; onBack: () => void }) {
  const [query, setQuery] = useState("");
  const results = query.trim() ? SEARCHABLE.filter((name) => name.includes(query.trim())) : [];
  return (
    <div className={screenBox}>
      <BackBar onBack={onBack} heading={TITLES.search} />
      <label className="flex flex-col gap-2 text-xl text-stone-800">
        메뉴 이름
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-14 rounded-xl border border-stone-300 bg-white px-4 text-2xl"
        />
      </label>
      {query.trim() && results.length === 0 && <p className={body}>찾는 메뉴가 없어요.</p>}
      <MenuList items={results} go={go} />
    </div>
  );
}

export function BalanceScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className={screenBox}>
      <BackBar onBack={onBack} heading={TITLES.balance} />
      <div className={card}>
        <p className={body}>늘봄 입출금통장</p>
        <p className="mt-2 text-4xl font-bold text-stone-900">{formatWon(BALANCE)}</p>
        <p className="mt-2 text-lg text-stone-500">연습용 잔액이에요.</p>
      </div>
    </div>
  );
}

const HISTORY_ROWS = [
  { date: "12.26", what: "손주 용돈", amount: -50000 },
  { date: "12.25", what: "연금 입금", amount: 320000 },
  { date: "12.20", what: "관리비", amount: -158000 },
  { date: "12.18", what: "마트", amount: -42500 },
  { date: "12.15", what: "자녀 입금", amount: 200000 },
];

export function HistoryScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className={screenBox}>
      <BackBar onBack={onBack} heading={TITLES.history} />
      <ul className={`${card} flex flex-col gap-3`}>
        {HISTORY_ROWS.map((row) => (
          <li key={row.date + row.what} className="flex justify-between text-xl">
            <span>
              <span className="mr-2 text-stone-500">{row.date}</span>
              {row.what}
            </span>
            <span className={row.amount < 0 ? "text-stone-900" : "text-emerald-700"}>
              {row.amount < 0 ? "-" : "+"}
              {formatWon(Math.abs(row.amount))}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-lg text-stone-500">연습용 내역이에요.</p>
    </div>
  );
}

const BILLS = [
  { what: "전기요금", amount: 43200 },
  { what: "아파트 관리비", amount: 158000 },
];

export function BillsScreen({ onBack }: { onBack: () => void }) {
  const [notice, setNotice] = useState(false);
  return (
    <div className={screenBox}>
      <BackBar onBack={onBack} heading={TITLES.bills} />
      {BILLS.map((bill) => (
        <div key={bill.what} className={`${card} flex items-center justify-between`}>
          <span className="text-xl">
            {bill.what}
            <span className="block text-2xl font-bold">{formatWon(bill.amount)}</span>
          </span>
          <button
            type="button"
            aria-label={`${bill.what} 납부하기`}
            className="min-h-14 rounded-xl bg-emerald-700 px-4 text-xl font-bold text-white"
            onClick={() => setNotice(true)}
          >
            납부하기
          </button>
        </div>
      ))}
      {notice && <p className={body}>연습용 앱에서는 납부까지 하지 않아요.</p>}
    </div>
  );
}

export function EventScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className={screenBox}>
      <BackBar onBack={onBack} heading={TITLES.event} />
      <p className={body}>봄맞이 이벤트 안내예요. 연습용 앱이라 참여는 할 수 없어요.</p>
    </div>
  );
}

export function EmptyScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className={screenBox}>
      <BackBar onBack={onBack} heading={EMPTY_TITLE} />
      <p className={body}>이 메뉴는 연습용 앱에서 열리지 않아요. 왼쪽 위 ←를 눌러 돌아가요.</p>
    </div>
  );
}
