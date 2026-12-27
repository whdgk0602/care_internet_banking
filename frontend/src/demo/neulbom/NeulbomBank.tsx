"use client";

import { useEffect, useState } from "react";
import { PracticeBanner } from "@/practice/screens/PracticeBanner";
import { TAB_SCREENS, type NeulbomScreen } from "./menu";
import {
  BalanceScreen,
  BillsScreen,
  EmptyScreen,
  EventPopup,
  EventScreen,
  HistoryScreen,
  HomeScreen,
  InquiryScreen,
  MenuScreen,
  ProductsScreen,
  SearchScreen,
  TabBar,
  TransferScreen,
} from "./screens";
import { page } from "./ui";

/**
 * 늘봄뱅크 (가상): a busy virtual bank for menu finding. It opens with an event popup, has ads,
 * a quick menu, five bottom tabs and a full menu of about 25 items with search, like real apps.
 * Only four places lead anywhere (transfer, balance, history, bills); the rest open a shared
 * empty screen. Back goes to the screen you came from; a bottom tab starts a fresh trail.
 */
export function NeulbomBank() {
  const [trail, setTrail] = useState<NeulbomScreen[]>(["home"]);
  const [popup, setPopup] = useState(true);
  const screen = trail[trail.length - 1];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  const go = (to: NeulbomScreen) => setTrail((t) => [...t, to]);
  const goTab = (to: NeulbomScreen) => setTrail(to === "home" ? ["home"] : to === "menu" ? [...trail, "menu"] : ["home", to]);
  const back = () => setTrail((t) => (t.length > 1 ? t.slice(0, -1) : t));

  return (
    <div className={page}>
      <PracticeBanner />
      <p className="bg-emerald-700 px-5 py-3 text-xl font-bold text-white">늘봄뱅크 (가상)</p>
      <main className="p-5">
        {screen === "home" && <HomeScreen go={go} />}
        {screen === "inquiry" && <InquiryScreen go={go} />}
        {screen === "transfer" && <TransferScreen />}
        {screen === "products" && <ProductsScreen go={go} />}
        {screen === "menu" && <MenuScreen go={go} onBack={back} />}
        {screen === "search" && <SearchScreen go={go} onBack={back} />}
        {screen === "balance" && <BalanceScreen onBack={back} />}
        {screen === "history" && <HistoryScreen onBack={back} />}
        {screen === "bills" && <BillsScreen onBack={back} />}
        {screen === "event" && <EventScreen onBack={back} />}
        {screen === "empty" && <EmptyScreen onBack={back} />}
      </main>
      {TAB_SCREENS.includes(screen) && <TabBar current={screen} go={goTab} />}
      {popup && (
        <EventPopup
          onClose={() => setPopup(false)}
          onDetail={() => {
            setPopup(false);
            go("event");
          }}
        />
      )}
    </div>
  );
}
