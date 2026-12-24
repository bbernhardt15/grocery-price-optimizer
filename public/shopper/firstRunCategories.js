/**
 * First-run category questions stay on the groceries this trip actually uses.
 * An empty list falls back to a short set of core staples. Later editing still
 * sees every category.
 */

import { familyFromQuery, PREFERENCE_CATEGORIES } from "./stapleFamilies.js";

export const CORE_STAPLE_IDS = ["milk", "eggs", "bread", "butter", "cheese", "chicken", "bananas", "yogurt"];

const LIST_KEY = "gg-list";

function clean(value, max = 80) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

/** Family ids present on the current trip, in list order. */
export function familiesOnList(items) {
  const ids = [];
  const seen = new Set();
  for (const item of items || []) {
    const named = clean(item?.family, 40).toLowerCase();
    const family =
      named && PREFERENCE_CATEGORIES.some((row) => row.id === named)
        ? named
        : familyFromQuery(item?.name || item?.familyName || item?.catalogName || item?.query || item?.label || "");
    if (!family || seen.has(family)) continue;
    seen.add(family);
    ids.push(family);
  }
  return ids;
}

/**
 * Categories for the first-run "what do you buy?" walk.
 * List families win. An empty list uses core staples that exist in the catalog of families.
 */
export function firstRunCategories(allCategories, listItems) {
  const all = Array.isArray(allCategories) && allCategories.length ? allCategories : PREFERENCE_CATEGORIES;
  const byId = new Map(all.map((row) => [row.id, row]));
  const onList = familiesOnList(listItems).filter((id) => byId.has(id));
  const wanted = onList.length ? onList : CORE_STAPLE_IDS.filter((id) => byId.has(id));
  return wanted.map((id) => byId.get(id)).filter(Boolean);
}

export function readStoredList(storage) {
  if (!storage?.getItem) return [];
  try {
    const parsed = JSON.parse(storage.getItem(LIST_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** First-run walk uses the focused set. A finished or skipped profile keeps every category for editing. */
export function categoryScopeFor(profile, returnTo) {
  if (returnTo) return "all";
  const status = profile?.onboarding?.status;
  if (status === "done" || status === "skipped") return "all";
  return "focused";
}
