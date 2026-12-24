/**
 * Shopper-entered loyalty and fuel-point estimates.
 * These figures stay on the device. They are never store data, never
 * catalog prices, and never mixed into the pre-tax shelf subtotal.
 */

export const LOYALTY_KEY = "gg-loyalty-estimate";
export const LOYALTY_LABEL = "Your loyalty / fuel estimate";
export const YOUR_ESTIMATE = "Your estimate";
export const LOYALTY_HONESTY =
  "Your estimate, not store data. Shelf totals stay before tax and do not include this.";
export const LOYALTY_DOLLARS_MAX = 500;
export const FUEL_CENTS_MAX = 200;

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

/** Empty stays empty. Zero is kept so a shopper can record no savings. */
export function parseOptionalAmount(value, max) {
  if (value == null) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return null;
  const cap = Number(max);
  const rounded = Math.round(amount * 100) / 100;
  if (Number.isFinite(cap) && rounded > cap) return cap;
  return rounded;
}

export function emptyLoyaltyEstimate() {
  return { tripDollars: null, fuelCentsPerGal: null, byStore: {} };
}

function cleanByStore(raw) {
  const next = {};
  if (!raw || typeof raw !== "object") return next;
  for (const [name, value] of Object.entries(raw)) {
    const key = storeKey(name);
    const amount = parseOptionalAmount(value, LOYALTY_DOLLARS_MAX);
    if (!key || amount == null) continue;
    next[key] = amount;
  }
  return next;
}

export function normalizeLoyaltyEstimate(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    tripDollars: parseOptionalAmount(source.tripDollars, LOYALTY_DOLLARS_MAX),
    fuelCentsPerGal: parseOptionalAmount(source.fuelCentsPerGal, FUEL_CENTS_MAX),
    byStore: cleanByStore(source.byStore),
  };
}

export function readLoyaltyEstimate(storage) {
  try {
    const raw = storage?.getItem?.(LOYALTY_KEY);
    if (raw == null || String(raw).trim() === "") return emptyLoyaltyEstimate();
    return normalizeLoyaltyEstimate(JSON.parse(String(raw)));
  } catch {
    return emptyLoyaltyEstimate();
  }
}

export function saveLoyaltyEstimate(storage, value) {
  const next = normalizeLoyaltyEstimate(value);
  try {
    if (!loyaltyHasValue(next)) storage?.removeItem?.(LOYALTY_KEY);
    else storage?.setItem?.(LOYALTY_KEY, JSON.stringify(next));
  } catch {
    /* private browsing */
  }
  return next;
}

export function loyaltyHasValue(estimate) {
  const row = normalizeLoyaltyEstimate(estimate);
  if (row.tripDollars != null || row.fuelCentsPerGal != null) return true;
  return Object.keys(row.byStore).length > 0;
}

export function storeLoyaltyDollars(estimate, storeName) {
  const row = normalizeLoyaltyEstimate(estimate);
  const key = storeKey(storeName);
  if (!key) return null;
  return Object.prototype.hasOwnProperty.call(row.byStore, key) ? row.byStore[key] : null;
}

/** Sum of the shopper's dollar estimates. Fuel ¢/gal stays a separate figure. */
export function loyaltyDollarTotal(estimate, storeNames) {
  const row = normalizeLoyaltyEstimate(estimate);
  let total = row.tripDollars || 0;
  const names = Array.isArray(storeNames) ? storeNames : Object.keys(row.byStore);
  const seen = new Set();
  for (const name of names) {
    const key = storeKey(name);
    if (!key || seen.has(key.toLowerCase())) continue;
    seen.add(key.toLowerCase());
    const amount = storeLoyaltyDollars(row, key);
    if (amount != null) total += amount;
  }
  if (!names.length) {
    for (const amount of Object.values(row.byStore)) total += Number(amount) || 0;
  }
  return Math.round(total * 100) / 100;
}

function fieldValue(amount) {
  return amount == null ? "" : String(amount);
}

/**
 * Collapsed editor. Unused estimates add only the summary line.
 * @param {ReturnType<typeof normalizeLoyaltyEstimate>} estimate
 * @param {string[]} [storeNames]
 */
export function loyaltyEstimateFieldsHtml(estimate, storeNames = [], escapeHtml = escapeText) {
  const row = normalizeLoyaltyEstimate(estimate);
  const stores = (storeNames || []).map(storeKey).filter(Boolean);
  const storeFields = stores
    .map((name) => {
      const amount = storeLoyaltyDollars(row, name);
      return `<label class="loyalty-field">${escapeHtml(name)} loyalty or fuel, in dollars
        <input data-loyalty-store="${escapeHtml(name)}" inputmode="decimal" value="${escapeHtml(fieldValue(amount))}" aria-label="${escapeHtml(`Your estimate of loyalty or fuel savings at ${name}, in dollars`)}" />
      </label>`;
    })
    .join("");
  return `<details class="loyalty-estimate" data-loyalty-estimate="1">
    <summary>${escapeHtml(LOYALTY_LABEL)}</summary>
    <p class="muted">${escapeHtml(LOYALTY_HONESTY)}</p>
    <label class="loyalty-field">Trip savings, in dollars
      <input id="loyalty-trip" inputmode="decimal" value="${escapeHtml(fieldValue(row.tripDollars))}" aria-label="Your estimate of loyalty or fuel savings for this trip, in dollars" />
    </label>
    <label class="loyalty-field">Fuel points, in cents per gallon
      <input id="loyalty-fuel" inputmode="decimal" value="${escapeHtml(fieldValue(row.fuelCentsPerGal))}" aria-label="Your estimate of fuel-point value, in cents per gallon" />
    </label>
    ${storeFields}
  </details>`;
}

/**
 * Visible only after the shopper enters a figure. Never folded into shelf totals.
 * @param {ReturnType<typeof normalizeLoyaltyEstimate>} estimate
 * @param {string[]} [storeNames]
 */
export function loyaltyEstimateDisplayHtml(estimate, storeNames = [], escapeHtml = escapeText) {
  const row = normalizeLoyaltyEstimate(estimate);
  if (!loyaltyHasValue(row)) return "";
  const dollars = loyaltyDollarTotal(row, storeNames);
  const lines = [];
  if (row.tripDollars != null || Object.keys(row.byStore).length) {
    lines.push(`<p>${escapeHtml(`${YOUR_ESTIMATE}: ${money(dollars)} loyalty / fuel savings`)}</p>`);
  }
  if (row.fuelCentsPerGal != null) {
    lines.push(`<p>${escapeHtml(`${YOUR_ESTIMATE}: ${row.fuelCentsPerGal}¢ per gallon`)}</p>`);
  }
  const stores = (storeNames || []).map(storeKey).filter(Boolean);
  for (const name of stores) {
    const amount = storeLoyaltyDollars(row, name);
    if (amount == null) continue;
    lines.push(`<p class="muted">${escapeHtml(`${YOUR_ESTIMATE} at ${name}: ${money(amount)}`)}</p>`);
  }
  return `<section class="your-estimate" data-your-estimate="1">
    <p class="your-estimate-kicker">${escapeHtml(YOUR_ESTIMATE)}</p>
    ${lines.join("")}
    <p class="muted">${escapeHtml(LOYALTY_HONESTY)}</p>
  </section>`;
}

export function storeLoyaltyLineHtml(estimate, storeName, escapeHtml = escapeText) {
  const amount = storeLoyaltyDollars(estimate, storeName);
  if (amount == null) return "";
  return `<p class="your-estimate-line" data-store-estimate="${escapeHtml(storeKey(storeName))}">${escapeHtml(`${YOUR_ESTIMATE}: ${money(amount)}`)}</p>`;
}
