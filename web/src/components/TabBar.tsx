import { AccountIcon, CompareIcon, ListIcon, ShopIcon } from "./Icons";
import { badgeCount, navigate, useAppState } from "../state/store";
import type { TabId } from "../lib/types";

const TABS: Array<{ id: TabId; label: string; icon: () => unknown }> = [
  { id: "shop", label: "Shop", icon: ShopIcon },
  { id: "list", label: "List", icon: ListIcon },
  { id: "compare", label: "Compare", icon: CompareIcon },
  { id: "account", label: "Account", icon: AccountIcon },
];

export function TabBar() {
  const state = useAppState();
  const count = badgeCount();
  return (
    <nav class="tabbar" aria-label="Main">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          class="tab"
          aria-current={state.tab === tab.id ? "page" : undefined}
          onClick={() => navigate(tab.id)}
        >
          {tab.icon()}
          {tab.label}
          {tab.id === "list" && count > 0 ? <span class="badge">{count > 99 ? "99+" : count}</span> : null}
        </button>
      ))}
    </nav>
  );
}
