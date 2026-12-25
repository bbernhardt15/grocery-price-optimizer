import type { OptimizePlan, PlanStore } from "./types";

export type StoreTotal = {
  storeName: string;
  total: number;
  filled: number;
  missing: number;
};

export type CompareBreakdown = {
  splitTotal: number;
  splitStores: number;
  singles: StoreTotal[];
  bestSingle: StoreTotal | null;
  savings: number;
  splitBetter: boolean;
};

export function displayStoreName(storeName: string, bannerName: string): string {
  return storeName.trim().toLowerCase() === "kroger" ? bannerName : storeName;
}

export function singleStoreTotals(plan: OptimizePlan, bannerName: string): StoreTotal[] {
  const names = ["Kroger", "Walmart"];
  const lines = plan.stores.flatMap((store) => store.items);
  return names.map((storeName) => {
    let total = 0;
    let filled = 0;
    let missing = 0;
    for (const item of lines) {
      const fromOffers = (item.offers || []).find((offer) => offer.storeName.toLowerCase() === storeName.toLowerCase());
      const price = fromOffers?.price ?? (item.storeName.toLowerCase() === storeName.toLowerCase() ? item.price : null);
      if (price == null) {
        missing += 1;
        continue;
      }
      filled += 1;
      total += price * Math.max(1, item.quantity);
    }
    return {
      storeName: displayStoreName(storeName, bannerName),
      total: Math.round(total * 100) / 100,
      filled,
      missing,
    };
  });
}

export function compareBreakdown(plan: OptimizePlan, bannerName: string): CompareBreakdown {
  const singles = singleStoreTotals(plan, bannerName);
  const complete = singles.filter((store) => store.missing === 0 && store.filled > 0);
  const bestSingle = (complete.length ? complete : singles).slice().sort((a, b) => a.total - b.total)[0] || null;
  const splitTotal = Math.round((plan.total || 0) * 100) / 100;
  const savings = bestSingle ? Math.round((bestSingle.total - splitTotal) * 100) / 100 : 0;
  return {
    splitTotal,
    splitStores: plan.stores.length,
    singles,
    bestSingle,
    savings,
    splitBetter: Boolean(bestSingle && plan.stores.length > 1 && savings > 0.009),
  };
}

export function latestPriceSeen(plan: OptimizePlan): string | null {
  const stamps = plan.stores
    .flatMap((store) => store.items)
    .map((item) => item.priceSeenAt)
    .filter((value): value is string => Boolean(value))
    .sort();
  return stamps.at(-1) || null;
}

export function formatFreshness(iso: string | null, now = Date.now()): string {
  if (!iso) return "Prices just checked";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "Prices just checked";
  const minutes = Math.max(0, Math.round((now - then) / 60000));
  if (minutes < 2) return "Prices updated just now";
  if (minutes < 60) return `Prices updated ${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Prices updated ${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `Saved ${days} day${days === 1 ? "" : "s"} ago — refresh for current prices`;
}
