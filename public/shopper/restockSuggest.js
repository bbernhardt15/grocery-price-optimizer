/**
 * Restock suggestions from past-trip cadence and the last shelf scan.
 * Cadence needs the same grocery on at least two recent trips, and the time
 * since the last buy must meet the typical gap. Shelf rows count when they
 * were marked low or empty.
 */

import { familyFromQuery } from "./stapleFamilies.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_TRIPS = 8;
const SHELF_KEY = "gg-shelf-scan";
const DISMISS_KEY = "gg-restock-dismissed";

function clean(value, max = 80) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function itemKey(item) {
  const upc = String(item?.upc || "").replace(/\D/g, "");
  if (upc.length >= 8) return `upc:${upc.replace(/^0+/, "")}`;
  const family = familyFromQuery(item?.name || item?.label || "");
  if (family) return `family:${family}`;
  const name = clean(item?.name || item?.label, 80).toLowerCase();
  return name ? `name:${name}` : "";
}

function median(values) {
  const rows = values.filter((value) => Number.isFinite(value) && value > 0).slice().sort((a, b) => a - b);
  if (!rows.length) return 0;
  const mid = Math.floor(rows.length / 2);
  return rows.length % 2 ? rows[mid] : Math.round((rows[mid - 1] + rows[mid]) / 2);
}

function listKeys(listItems) {
  const keys = new Set();
  for (const item of listItems || []) {
    const key = itemKey({
      name: item?.name || item?.familyName || item?.catalogName || item?.product?.name,
      upc: item?.upc || item?.product?.upc,
    });
    if (key) keys.add(key);
  }
  return keys;
}

/** Cadence hits from recent finished trips. */
export function tripCadenceSuggestions(trips, now = Date.now()) {
  const recent = [...(trips || [])]
    .filter((trip) => Number(trip?.at) > 0)
    .sort((a, b) => Number(b.at) - Number(a.at))
    .slice(0, RECENT_TRIPS);
  const byKey = new Map();
  for (const trip of recent) {
    const seen = new Set();
    for (const store of trip.stores || []) {
      for (const item of store.items || []) {
        const key = itemKey(item);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const row = byKey.get(key) || { key, name: clean(item.name, 80), upc: String(item.upc || "").replace(/\D/g, ""), times: [] };
        row.times.push(Number(trip.at));
        byKey.set(key, row);
      }
    }
  }
  const suggestions = [];
  for (const row of byKey.values()) {
    if (row.times.length < 2) continue;
    const times = row.times.slice().sort((a, b) => a - b);
    const gaps = [];
    for (let index = 1; index < times.length; index += 1) gaps.push(times[index] - times[index - 1]);
    const typicalGapMs = median(gaps);
    if (!(typicalGapMs > 0)) continue;
    const lastAt = times[times.length - 1];
    if (now - lastAt < typicalGapMs) continue;
    suggestions.push({
      key: row.key,
      name: row.name,
      upc: row.upc,
      reason: "cadence",
      typicalGapMs,
      lastAt,
      trips: times.length,
    });
  }
  return suggestions.sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
}

export function shelfRestockSuggestions(shelfItems) {
  const suggestions = [];
  const seen = new Set();
  for (const item of shelfItems || []) {
    const low = item?.choice === "low" || item?.choice === "out" || item?.fullness === "low" || item?.fullness === "empty";
    if (!low) continue;
    const key = itemKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    suggestions.push({
      key,
      name: clean(item.label || item.name, 80),
      reason: item.choice === "out" || item.fullness === "empty" ? "empty" : "low",
    });
  }
  return suggestions.sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
}

export function mergeRestockSuggestions(input = {}) {
  const now = Number(input.now) > 0 ? Number(input.now) : Date.now();
  const dismissed = new Set(input.dismissed || []);
  const onList = listKeys(input.listItems);
  const merged = new Map();
  for (const row of [...tripCadenceSuggestions(input.trips, now), ...shelfRestockSuggestions(input.shelfItems)]) {
    if (!row.key || dismissed.has(row.key) || onList.has(row.key)) continue;
    const prev = merged.get(row.key);
    if (!prev) {
      merged.set(row.key, row);
      continue;
    }
    merged.set(row.key, { ...prev, ...row, reason: prev.reason === "cadence" ? prev.reason : row.reason });
  }
  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
}

export function restockHomeHtml(suggestions, escapeHtml = (value) => String(value || "")) {
  const rows = Array.isArray(suggestions) ? suggestions : [];
  if (!rows.length) return "";
  const chips = rows
    .slice(0, 8)
    .map(
      (row) =>
        `<button type="button" class="mini-chip restock-chip" data-restock-add="${escapeHtml(row.key)}" data-restock-name="${escapeHtml(row.name)}">${escapeHtml(row.name)}</button>`
    )
    .join("");
  return `<section class="restock-home" id="restock-panel" aria-label="Suggested restock">
    <div class="restock-head">
      <strong>Suggested restock</strong>
      <button type="button" class="text-btn" data-restock-dismiss>Dismiss</button>
    </div>
    <div class="mini-row restock-chips">${chips}</div>
  </section>`;
}

export function readShelfScan(storage) {
  if (!storage?.getItem) return [];
  try {
    const parsed = JSON.parse(storage.getItem(SHELF_KEY) || "null");
    if (Array.isArray(parsed)) return parsed;
    return Array.isArray(parsed?.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

export function saveShelfScan(storage, items, at = Date.now()) {
  if (!storage?.setItem) return [];
  const rows = (items || []).map((item) => ({
    name: clean(item.label || item.name, 80),
    label: clean(item.label || item.name, 80),
    family: clean(item.family, 40),
    fullness: item.fullness || "unknown",
    choice: item.choice || "",
  }));
  storage.setItem(SHELF_KEY, JSON.stringify({ at, items: rows }));
  return rows;
}

export function readRestockDismissed(storage) {
  if (!storage?.getItem) return [];
  try {
    const parsed = JSON.parse(storage.getItem(DISMISS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.map((value) => String(value)) : [];
  } catch {
    return [];
  }
}

export function dismissRestock(storage, keys) {
  const next = [...new Set([...(readRestockDismissed(storage) || []), ...(keys || [])])].slice(0, 80);
  storage?.setItem?.(DISMISS_KEY, JSON.stringify(next));
  return next;
}

export { DAY_MS, SHELF_KEY, DISMISS_KEY };
