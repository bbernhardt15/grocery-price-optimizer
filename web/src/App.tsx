import { useEffect } from "preact/hooks";
import { TabBar } from "./components/TabBar";
import { api } from "./lib/api";
import { applyTheme, watchSystemTheme } from "./lib/theme";
import type { BannerInfo } from "./lib/types";
import { Account } from "./screens/Account";
import { Compare } from "./screens/Compare";
import { ListScreen } from "./screens/List";
import { Onboarding } from "./screens/Onboarding";
import { Shop } from "./screens/Shop";
import { navigate, setBanner, syncTabFromLocation, useAppState } from "./state/store";

export function App() {
  const state = useAppState();

  useEffect(() => {
    const onPop = () => syncTabFromLocation();
    window.addEventListener("popstate", onPop);
    const stopTheme = watchSystemTheme(() => {
      if (state.theme === "system") applyTheme("system");
    });
    return () => {
      window.removeEventListener("popstate", onPop);
      stopTheme();
    };
  }, [state.theme]);

  useEffect(() => {
    if (!state.zip) return;
    void api<BannerInfo>(`/api/kroger/banner?zip=${state.zip}`)
      .then((banner) => setBanner(banner))
      .catch(() => undefined);
  }, [state.zip]);

  if (!state.zip) return <Onboarding />;

  return (
    <div class="app">
      <header class="topbar">
        <a class="brand-lockup" href="/" onClick={(event) => { event.preventDefault(); navigate("shop"); }}>
          <img src="/brand/gitter-icon.svg" alt="" width="36" height="36" />
          <strong>Grocery Gitter</strong>
        </a>
        <button type="button" class="zip-chip" onClick={() => navigate("account")}>
          {state.zip} · {state.bannerName} + Walmart
        </button>
      </header>
      {state.tab === "shop" ? <Shop /> : null}
      {state.tab === "list" ? <ListScreen /> : null}
      {state.tab === "compare" ? <Compare /> : null}
      {state.tab === "account" ? <Account /> : null}
      <TabBar />
      {state.toast ? <div class="toast">{state.toast}</div> : null}
    </div>
  );
}
