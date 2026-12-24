/**
 * Words on the receipt step. Paper checkout slips are a poor source:
 * the names are shortened and the barcode is missing.
 */

import { basketTeaserHtml, frequencyLine, learnedCategory } from "./intakePresent.js";
import { isStoreBrand } from "./productPreference.js";
import { learnedActionsHtml } from "./learnedActions.js";
import { learnedRulePillHtml } from "./learnedRule.js";
import { joinBrandName, tripAddHtml } from "./tripAdd.js";

export const RECEIPT_TITLE = "Teach Gitter your usual groceries";

export const ADD_TRIP_LABEL = "Add these items to my trip";
export const EMPTY_TRIP_LABEL = "Start with an empty trip";

export const RECEIPT_HINT = "Use a screenshot or PDF from the store's order history. We'll learn the brands you already buy.";

export const LEARNED_PURPOSE =
  "This teaches the brands you already buy. It does not add them to a trip until you say so.";

/** Preferences home for Meat & Seafood when this receipt did not include it. */
export function meatPreferenceHtml(mode) {
  const current = mode === "never" || mode === "cheapest" ? mode : "";
  const note =
    current === "never"
      ? "Meat & Seafood left off."
      : current === "cheapest"
        ? "Using the lowest Meat & Seafood price."
        : "A receipt only asks about Meat & Seafood when it was on that receipt. Set it here anytime.";
  return `<section class="missing-depts" data-meat-pref>
    <h3>Meat & Seafood</h3>
    <p class="muted">${escapeText(note)}</p>
    <div class="mini-row">
      <button type="button" class="mini-chip" data-meat-mode="cheapest" aria-pressed="${current === "cheapest" ? "true" : "false"}">Use the lowest Meat &amp; Seafood price</button>
      <button type="button" class="text-btn" data-meat-mode="never" aria-pressed="${current === "never" ? "true" : "false"}">Leave Meat &amp; Seafood off</button>
    </div>
  </section>`;
}

export const PAPER_WARNING =
  "Photos of paper receipts don't work well: names are abbreviated and there is no UPC or barcode.";

export const PRIVACY_NOTE =
  "We read the pictures only to pick out grocery items. We don't keep the pictures after this step, and we don't save your address, loyalty card, or order number.";

export const PHOTO_OFF_RECEIPT =
  "Photo reading isn't switched on yet. Paste the order text, or upload a PDF or a text file.";

export const STORE_HINTS = [
  { store: "Kroger", hint: "Account, then Purchases or Order History. Open an order and screenshot it, or save a PDF." },
  { store: "Walmart", hint: "Account, then Purchase history. Open an order and screenshot it." },
  { store: "Target", hint: "Account, then Orders. Open an order and screenshot it." },
  { store: "Instacart", hint: "Orders, then open an order and screenshot it." },
  { store: "Amazon", hint: "Amazon Fresh or Whole Foods: Your Orders, open the order, screenshot it." },
  { store: "Email", hint: "Open the store's receipt and screenshot it, or save the PDF." },
];

function joinLineName(line) {
  return joinBrandName(line?.brand, line?.name);
}

function escapeText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function learnedChoice(row) {
  if (row?.mode === "never") return "I don't buy it";
  if (row?.mode === "storeBrand") return "Store brand";
  if (row?.mode === "cheapestPicks") {
    const brands = (row.brands || []).filter(Boolean);
    return brands.length ? `Cheapest of ${brands.join(", ")}` : "Cheapest of my picks";
  }
  if (row?.mode === "cheapest") return "Cheapest overall";
  return row?.brand || "Name brand";
}

const LEARNED_MODES = new Set(["brand", "storeBrand", "cheapest", "cheapestPicks", "never"]);

/**
 * Change one row. A click with no family, or a mode we don't know,
 * returns the same list. It never clears the other rows.
 * @param {object[]} rows
 * @param {{ family?: string, mode?: string, brand?: string, brands?: string[], allowEmpty?: boolean }} choice
 */
export function applyLearnedChoice(rows, choice) {
  const list = Array.isArray(rows) ? rows : [];
  const family = String(choice?.family || "").trim();
  const mode = String(choice?.mode || "");
  if (!family || !LEARNED_MODES.has(mode) || !list.some((row) => row?.family === family)) return list;
  const brand = String(choice?.brand || "").replace(/\s+/g, " ").trim();
  const brands = Array.isArray(choice?.brands)
    ? choice.brands.map((item) => String(item || "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 12)
    : brand
      ? [brand]
      : [];
  if (mode === "brand" && !brand && !choice?.allowEmpty) return list;
  if (mode === "cheapestPicks" && !brands.length) return list;
  return list.map((row) => {
    if (row?.family !== family) return row;
    const remembered = String(row?.nameBrand || row?.brand || "").replace(/\s+/g, " ").trim();
    if (mode === "brand") {
      const named = brand || remembered;
      return { ...row, mode: "brand", brand: named, brands: named ? [named] : [], nameBrand: named };
    }
    if (mode === "cheapestPicks") return { ...row, mode, brand: brands[0] || "", brands, nameBrand: remembered };
    return { ...row, mode, brand: "", brands: row.brands || [], nameBrand: remembered };
  });
}

/** The name brand to restore after Store brand or Cheapest overall. */
export function rememberedNameBrand(row) {
  return String(row?.nameBrand || row?.brand || "").replace(/\s+/g, " ").trim();
}

export function receiptUploadHtml() {
  const hints = STORE_HINTS.map(
    (row) =>
      `<details class="store-find"><summary>${escapeText(row.store)}</summary><p>${escapeText(row.hint)}</p></details>`
  ).join("");
  return `<div class="receipt-upload">
    <label class="drop-zone drop-primary drop-hero">
      <input id="profile-receipt-input" type="file" accept="image/*,.pdf,.txt,.csv,text/plain,application/pdf" multiple />
      <span class="drop-title">Drop PDFs or screenshots</span>
      <span class="muted">Tap to upload a screenshot or PDF from order history.</span>
    </label>
    <div id="profile-receipt-files" class="receipt-files"></div>
    <p class="digital-note">Use digital order history. Paper receipts are a poor source.</p>
    <p class="paper-note quiet">${escapeText(PAPER_WARNING)}</p>
    <details class="where-find faq-accordion" data-faq="1">
      <summary>Where do I find it?</summary>
      <div class="store-finds">${hints}</div>
    </details>
    <p class="receipt-privacy">${escapeText(PRIVACY_NOTE)}</p>
    <details class="receipt-paste">
      <summary>Paste order text instead</summary>
      <label class="profile-field">Order text
        <textarea id="profile-receipt-paste" maxlength="50000" placeholder="Paste a Kroger, Walmart, Target, Instacart, or emailed order"></textarea>
      </label>
      <p id="profile-receipt-paste-hint" class="status" role="status" hidden></p>
      <p id="profile-receipt-error" class="status" role="alert" hidden></p>
    </details>
  </div>`;
}

const CHAIN_BRANDS = {
  kroger: ["kroger", "simple truth", "private selection"],
  walmart: ["great value", "marketside", "equate", "sam's choice", "sams choice"],
  target: ["good & gather", "market pantry", "up & up", "favorite day"],
};

export function storeBrandsFor(stores) {
  const selected = (stores || []).map((store) => String(store || "").toLowerCase());
  const names = [];
  if (selected.some((store) => store.includes("kroger"))) names.push("Kroger", "Simple Truth", "Private Selection");
  if (selected.some((store) => store.includes("walmart"))) names.push("Great Value", "Marketside", "Equate", "Sam's Choice");
  if (selected.some((store) => store.includes("target"))) names.push("Good & Gather", "Market Pantry", "Up & Up");
  return names;
}

function chainOf(brand) {
  const key = String(brand || "").trim().toLowerCase();
  for (const [chain, names] of Object.entries(CHAIN_BRANDS)) {
    if (names.some((name) => key === name)) return chain;
  }
  return "";
}

/** A store brand is shown only for a chain the shopper selected. Name brands are not chained. */
export function brandFitsStores(brand, stores) {
  const chain = chainOf(brand);
  if (!chain) return !isStoreBrand(brand);
  const selected = (stores || []).map((store) => String(store || "").toLowerCase());
  return selected.some((store) => store.includes(chain));
}

/**
 * Chips for one learned rule.
 * Name brand is name brands only. Store brand is the selected chains only.
 * Cheapest overall is every brand, so it has no chips.
 */
export function brandsForRule(brands, mode, stores) {
  const list = (brands || []).map((brand) => String(brand || "").trim()).filter(Boolean);
  if (mode === "cheapest") return [];
  if (mode === "storeBrand") return list.filter((brand) => isStoreBrand(brand) && brandFitsStores(brand, stores));
  return list.filter((brand) => !isStoreBrand(brand));
}

export function brandChipMarkup(brands, options = {}) {
  const pending = Boolean(options.pending);
  const family = escapeText(options.family || "");
  if (pending) {
    return `<fieldset class="brand-group"><legend>Brands</legend><div class="brand-picks" role="group" aria-label="Brands" aria-busy="true"><p class="brand-loading" role="status">Loading brands</p><span class="brand-skel" aria-hidden="true"></span><span class="brand-skel" aria-hidden="true"></span><span class="brand-skel" aria-hidden="true"></span><span class="brand-skel" aria-hidden="true"></span></div></fieldset>`;
  }
  const names = brandsForRule(brands, options.rule || "brand", options.stores || []);
  if (!names.length && !pending) return "";
  const buttons = names
    .map((brand) => {
      const on = Boolean(options.selected?.has?.(String(brand).toLowerCase()));
      return `<button type="button" class="brand-pick" data-learned-toggle="brand" data-learned-family="${family}" data-learned-brand="${escapeText(brand)}" aria-pressed="${on ? "true" : "false"}">${escapeText(brand)}</button>`;
    })
    .join("");
  const retry = options.retry
    ? `<button type="button" class="text-btn" data-brand-retry="${family}">Load brands again</button>`
    : "";
  return `<fieldset class="brand-group"><legend>Brands</legend><div class="brand-picks" role="group" aria-label="Brands">${buttons}</div>${retry}</fieldset>`;
}

/** Inner markup for one learned card. The section element stays put. */
export function learnedCardInnerHtml(row, options = {}) {
  const guess = row?.confidence === "low" ? `<p class="confidence">Is this right?</p>` : "";
  const frequency = frequencyLine(row);
  const meta = frequency ? `<p class="learned-meta">${escapeText(frequency)}</p>` : "";
  const pending = Boolean(options.pending);
  const picker = options.editing
    ? learnedPickerHtml(row, options.brands || [], {
        pending,
        saved: Boolean(options.saved),
        retry: Boolean(options.retry),
        stores: options.stores || [],
      })
    : "";
  return `<div class="learned-copy">
          <h3>${escapeText(row?.label || row?.family)}</h3>
          ${learnedRulePillHtml(row)}
          ${meta}
          ${guess}
        </div>
        ${learnedActionsHtml(row?.family || "")}
        ${picker}`;
}

function learnedPickerHtml(row, brands, options = {}) {
  const family = escapeText(row?.family || "");
  const mode = row?.mode || "brand";
  const nameBrand = mode === "brand" || mode === "cheapestPicks";
  const selected = new Set(
    (row?.brands?.length ? row.brands : nameBrand && row?.brand ? [row.brand] : []).map((brand) => String(brand).toLowerCase())
  );
  const storeOnly = mode === "storeBrand";
  const names =
    mode === "cheapest"
      ? ""
      : brandChipMarkup(brands, {
          pending: options.pending,
          selected,
          family: row?.family || "",
          retry: options.retry,
          rule: mode,
          stores: options.stores || [],
        });
  const storeNote = storeOnly
    ? `<p class="muted store-brand-note">Store brand only. Name brands stay off this card.</p>`
    : mode === "brand"
      ? `<p class="muted store-brand-note">Name brands only. Store brands stay off this card.</p>`
      : "";
  const pickedCount = selected.size;
  const showPicks = pickedCount > 1 || row?.mode === "cheapestPicks";
  const rule = (mode, label) => {
    const on = mode === "brand" ? row?.mode === "brand" : row?.mode === mode;
    const saved = on && options.saved ? `<span class="rule-saved" data-rule-saved>Saved</span>` : "";
    return `<button type="button" class="rule-choice" data-learned-mode="${mode}" data-learned-family="${family}" aria-pressed="${on ? "true" : "false"}"><span class="rule-label">${label}</span>${saved}</button>`;
  };
  return `<div class="learned-picker" data-editor="${family}">
    <fieldset class="rule-group"><legend>Rule</legend>
      <div class="rule-list" role="radiogroup" aria-label="Rule">
        ${rule("brand", "Name brand")}
        ${rule("storeBrand", "Store brand")}
        ${showPicks ? rule("cheapestPicks", "Cheapest of my picks") : ""}
        ${rule("cheapest", "Cheapest overall")}
      </div>
    </fieldset>
    ${/meat|seafood/i.test(`${row?.family || ""} ${row?.label || ""}`) ? `<button type="button" class="text-btn rule-never" data-learned-mode="never" data-learned-family="${family}">I don't buy it</button>` : ""}
    ${storeNote}
    ${names}
  </div>`;
}

function lineCategory(line) {
  const label = String(line?.label || "").trim();
  if (label) return label;
  const family = String(line?.family || "").trim();
  if (family) return family.replace(/-/g, " ");
  return "Other";
}

/** Every parsed receipt line, grouped by the category we already know. */
export function learnedReceiptLinesHtml(lines) {
  const rows = Array.isArray(lines) ? lines : [];
  if (!rows.length) return "";
  const groups = new Map();
  rows.forEach((line, index) => {
    const category = lineCategory(line);
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push({ line, index });
  });
  const body = [...groups.entries()]
    .map(([category, groupRows]) => {
      const items = groupRows
        .map(({ line, index }) => {
          const price = Number(line?.price);
          const priceHtml = Number.isFinite(price) && price > 0 ? `<span class="learned-line-price">$${price.toFixed(2)}</span>` : "";
          const qty = Math.max(1, Math.floor(Number(line?.quantity) || 1));
          const qtyHtml = qty > 1 ? `<span class="muted"> ×${qty}</span>` : "";
          return `<li class="learned-line" data-learned-line="${index}"><span>${escapeText(joinLineName(line))}${qtyHtml}</span>${priceHtml}<button type="button" class="text-btn" data-line-remove="${index}">Remove</button></li>`;
        })
        .join("");
      return `<section class="learned-line-group"><p class="learned-group-title">${escapeText(category)}</p><ul class="learned-lines">${items}</ul></section>`;
    })
    .join("");
  return `<div class="learned-line-list"><p class="profile-label">${rows.length} item${rows.length === 1 ? "" : "s"} from this order</p>${body}</div>`;
}

export function learnedSummaryHtml(learned, options = {}) {
  const rows = learned || [];
  const editing = options.editingFamily || "";
  const brandsByFamily = options.brandsByFamily || {};
  const paper = options.paper ? `<p class="paper-note" role="status">${escapeText(options.paperNote || "")}</p>` : "";
  const groups = new Map();
  for (const row of rows) {
    const category = learnedCategory(row).label;
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(row);
  }
  const cards = [...groups.entries()]
    .map(([category, groupRows]) => {
      const body = groupRows
        .map((row) => {
          const pending = Boolean(options.pendingFamilies?.[row.family]);
          const inner = learnedCardInnerHtml(row, {
            editing: Boolean(editing && editing === row.family),
            brands: brandsByFamily[row.family] || [],
            pending,
            retry: Boolean(options.retryFamilies?.[row.family]),
            saved: Boolean(options.savedFamilies?.has?.(row.family)),
            stores: options.stores || [],
          });
          return `<section class="summary-row learned-row" data-learned-row="${escapeText(row.family)}" tabindex="-1">${inner}</section>`;
        })
        .join("");
      return `<section class="learned-group"><p class="learned-group-title">${escapeText(category)}</p>${body}</section>`;
    })
    .join("");
  const lines = learnedReceiptLinesHtml(options.lines || []);
  const empty = rows.length || (options.lines || []).length ? "" : `<p class="muted">Nothing to save from that. Allergies and diets still come first.</p>`;
  return `<div class="learned-summary"><p class="learned-purpose">${escapeText(LEARNED_PURPOSE)}</p>${paper}${empty}${lines}<div class="summary-list">${cards}</div>${basketTeaserHtml(options.lines, { firstReceipt: options.firstReceipt })}</div>`;
}

/** After Confirm: pick which learned lines join this trip. */
export function learnedTripChoiceHtml(lines) {
  return tripAddHtml(lines);
}
