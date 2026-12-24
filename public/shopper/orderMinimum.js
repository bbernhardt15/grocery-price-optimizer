/**
 * Pickup and delivery order-minimum reminders.
 * The repo holds no verified published store minimums, so a warning
 * appears only after the shopper enters one. Otherwise the screen
 * says that minimums and fees vary by store.
 */

export const ORDER_MIN_KEY = "gg-order-minimum";
export const ORDER_MIN_NOTE = "Order minimums and fees vary by store";
export const ORDER_MIN_MAX = 500;

/** Verified published minimums only. Empty on purpose: none are in this repo. */
export const PUBLISHED_ORDER_MINIMUMS = Object.freeze({});

function escapeText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function storeKey(name) {
  return String(name || "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseOptionalMinimum(value) {
  if (value == null) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.min(ORDER_MIN_MAX, Math.round(amount * 100) / 100);
}

export function emptyOrderMinimum() {
  return { tripMinimum: null, byStore: {}, note: "" };
}

function cleanByStore(raw) {
  const next = {};
  if (!raw || typeof raw !== "object") return next;
  for (const [name, value] of Object.entries(raw)) {
    const key = storeKey(name);
    const amount = parseOptionalMinimum(value);
    if (!key || amount == null) continue;
    next[key] = amount;
  }
  return next;
}

export function normalizeOrderMinimum(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const note = String(source.note || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return {
    tripMinimum: parseOptionalMinimum(source.tripMinimum),
    byStore: cleanByStore(source.byStore),
    note,
  };
}

export function readOrderMinimum(storage) {
  try {
    const raw = storage?.getItem?.(ORDER_MIN_KEY);
    if (raw == null || String(raw).trim() === "") return emptyOrderMinimum();
    return normalizeOrderMinimum(JSON.parse(String(raw)));
  } catch {
    return emptyOrderMinimum();
  }
}

export function saveOrderMinimum(storage, value) {
  const next = normalizeOrderMinimum(value);
  try {
    if (!orderMinimumHasValue(next)) storage?.removeItem?.(ORDER_MIN_KEY);
    else storage?.setItem?.(ORDER_MIN_KEY, JSON.stringify(next));
  } catch {
    /* private browsing */
  }
  return next;
}

export function orderMinimumHasValue(reminder) {
  const row = normalizeOrderMinimum(reminder);
  if (row.tripMinimum != null || row.note) return true;
  return Object.keys(row.byStore).length > 0;
}

export function publishedOrderMinimum(storeName) {
  const key = storeKey(storeName);
  if (!key) return null;
  const table = PUBLISHED_ORDER_MINIMUMS;
  for (const [name, value] of Object.entries(table)) {
    if (name.toLowerCase() === key.toLowerCase()) return parseOptionalMinimum(value);
  }
  return null;
}

export function shopperStoreMinimum(reminder, storeName) {
  const row = normalizeOrderMinimum(reminder);
  const key = storeKey(storeName);
  if (!key) return null;
  for (const [name, value] of Object.entries(row.byStore)) {
    if (name.toLowerCase() === key.toLowerCase()) return parseOptionalMinimum(value);
  }
  return null;
}

/**
 * Shopper-entered store minimum, then trip minimum, then a verified
 * published minimum. Never invents a store figure.
 */
export function effectiveOrderMinimum(storeName, reminder) {
  const shopperStore = shopperStoreMinimum(reminder, storeName);
  if (shopperStore != null) return { amount: shopperStore, source: "shopper" };
  const trip = normalizeOrderMinimum(reminder).tripMinimum;
  if (trip != null) return { amount: trip, source: "shopper" };
  const published = publishedOrderMinimum(storeName);
  if (published != null) return { amount: published, source: "published" };
  return null;
}

export function orderMinimumWarning(store, reminder) {
  const name = storeKey(store?.storeName || store?.name);
  const subtotal = Number(store?.subtotal);
  const minimum = effectiveOrderMinimum(name, reminder);
  if (!minimum || !Number.isFinite(subtotal) || subtotal <= 0) return null;
  if (subtotal + 0.009 >= minimum.amount) return null;
  const short = Math.round((minimum.amount - subtotal) * 100) / 100;
  const whose = minimum.source === "published" ? "published" : "your";
  return {
    storeName: name,
    subtotal,
    minimum: minimum.amount,
    short,
    source: minimum.source,
    text: `${name} is ${money(short)} under ${whose} ${money(minimum.amount)} pickup or delivery minimum. This shelf total is before tax.`,
  };
}

export function orderMinimumNoteHtml(reminder, escapeHtml = escapeText) {
  const row = normalizeOrderMinimum(reminder);
  if (row.note) {
    return `<p class="order-min-note" data-order-min-note="shopper">${escapeHtml(row.note)}</p>`;
  }
  if (orderMinimumHasValue(row)) {
    const trip = row.tripMinimum != null ? ` Your reminder: ${money(row.tripMinimum)}.` : "";
    return `<p class="order-min-note" data-order-min-note="set">${escapeHtml(`Pickup and delivery minimums use the reminder you entered.${trip}`)}</p>`;
  }
  return `<p class="order-min-note" data-order-min-note="vary">${escapeHtml(ORDER_MIN_NOTE)}</p>`;
}

export function orderMinimumWarningHtml(store, reminder, escapeHtml = escapeText) {
  const warning = orderMinimumWarning(store, reminder);
  if (!warning) return "";
  return `<p class="order-min-warn" data-order-min-warn="${escapeHtml(warning.storeName)}" role="status">${escapeHtml(warning.text)}</p>`;
}

function fieldValue(amount) {
  return amount == null ? "" : String(amount);
}

export function orderMinimumFieldsHtml(reminder, storeNames = [], escapeHtml = escapeText) {
  const row = normalizeOrderMinimum(reminder);
  const stores = (storeNames || []).map(storeKey).filter(Boolean);
  const storeFields = stores
    .map((name) => {
      const amount = shopperStoreMinimum(row, name);
      return `<label class="loyalty-field">${escapeHtml(name)} pickup or delivery minimum, in dollars
        <input data-order-min-store="${escapeHtml(name)}" inputmode="decimal" value="${escapeHtml(fieldValue(amount))}" aria-label="${escapeHtml(`Your reminder of the ${name} pickup or delivery minimum, in dollars`)}" />
      </label>`;
    })
    .join("");
  return `<details class="order-minimum" data-order-minimum="1">
    <summary>Pickup / delivery reminder</summary>
    <p class="muted">Optional. Enter a minimum only if you know it. Grocery Gitter does not look up store minimums.</p>
    <label class="loyalty-field">Trip minimum, in dollars
      <input id="order-min-trip" inputmode="decimal" value="${escapeHtml(fieldValue(row.tripMinimum))}" aria-label="Your reminder of a pickup or delivery minimum for this trip, in dollars" />
    </label>
    ${storeFields}
    <label class="loyalty-field">Your note
      <input id="order-min-note" maxlength="120" value="${escapeHtml(row.note)}" aria-label="Optional pickup or delivery reminder note" />
    </label>
  </details>`;
}

export function handoffMinimumHtml(store, reminder, escapeHtml = escapeText) {
  const warning = orderMinimumWarningHtml(store, reminder, escapeHtml);
  if (warning) return warning;
  return orderMinimumNoteHtml(reminder, escapeHtml);
}
