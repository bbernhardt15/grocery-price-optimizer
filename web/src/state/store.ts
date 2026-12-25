import { useSyncExternalStore } from "preact/compat";
import { addBrowseItem, addNamedItem, listCount, setQuantity, toggleChecked } from "../lib/list";
import { readBannerName, readList, readZip, writeBannerName, writeList, writeZip } from "../lib/storage";
import { applyTheme, readTheme } from "../lib/theme";
import type { BannerInfo, BillingStatus, BrowseItem, ListItem, OptimizePlan, TabId, ThemeChoice } from "../lib/types";

export type AppState = {
  zip: string;
  banner: BannerInfo | null;
  bannerName: string;
  list: ListItem[];
  theme: ThemeChoice;
  tab: TabId;
  plan: OptimizePlan | null;
  planAt: number | null;
  billing: BillingStatus | null;
  toast: string;
};

type Listener = () => void;

const listeners = new Set<Listener>();

function tabFromPath(pathname: string): TabId {
  if (pathname.startsWith("/list")) return "list";
  if (pathname.startsWith("/compare")) return "compare";
  if (pathname.startsWith("/account")) return "account";
  return "shop";
}

let state: AppState = {
  zip: typeof localStorage === "undefined" ? "" : readZip(),
  banner: null,
  bannerName: typeof localStorage === "undefined" ? "Kroger" : readBannerName(),
  list: typeof localStorage === "undefined" ? [] : readList(),
  theme: typeof localStorage === "undefined" ? "system" : readTheme(),
  tab: typeof location === "undefined" ? "shop" : tabFromPath(location.pathname),
  plan: null,
  planAt: null,
  billing: null,
  toast: "",
};

function emit(): void {
  for (const listener of listeners) listener();
}

function setState(patch: Partial<AppState>): void {
  state = { ...state, ...patch };
  emit();
}

export function getState(): AppState {
  return state;
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function navigate(tab: TabId): void {
  const path = tab === "shop" ? "/" : `/${tab}`;
  if (location.pathname !== path) history.pushState({ tab }, "", path);
  setState({ tab });
}

export function syncTabFromLocation(): void {
  setState({ tab: tabFromPath(location.pathname) });
}

export function setZip(zip: string, banner: BannerInfo | null): void {
  writeZip(zip);
  if (banner?.name) writeBannerName(banner.name);
  setState({ zip, banner, bannerName: banner?.name || state.bannerName });
}

export function setBanner(banner: BannerInfo): void {
  writeBannerName(banner.name);
  setState({ banner, bannerName: banner.name });
}

export function setTheme(theme: ThemeChoice): void {
  applyTheme(theme);
  setState({ theme });
}

export function replaceList(list: ListItem[]): void {
  writeList(list);
  setState({ list, plan: null, planAt: null });
}

export function addProduct(product: BrowseItem): void {
  replaceList(addBrowseItem(state.list, product));
}

export function addName(name: string, extra?: Partial<ListItem>): void {
  replaceList(addNamedItem(state.list, name, extra));
}

export function changeQty(id: string, quantity: number): void {
  replaceList(setQuantity(state.list, id, quantity));
}

export function checkItem(id: string): void {
  const list = toggleChecked(state.list, id);
  writeList(list);
  setState({ list });
}

export function clearTrip(): void {
  writeList([]);
  setState({ list: [], plan: null, planAt: null });
}

export function setPlan(plan: OptimizePlan | null): void {
  setState({ plan, planAt: plan ? Date.now() : null });
}

export function setBilling(billing: BillingStatus | null): void {
  setState({ billing });
}

export function showToast(toast: string): void {
  setState({ toast });
  window.setTimeout(() => {
    if (getState().toast === toast) setState({ toast: "" });
  }, 2400);
}

export function badgeCount(): number {
  return listCount(state.list.filter((item) => !item.checked));
}
