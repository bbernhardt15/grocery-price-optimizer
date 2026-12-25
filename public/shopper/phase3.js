/**
 * Phase 3 List, Compare, handoff, and In-Store helpers.
 * Pure strings and markup. Dynamic names always go through escapeHtml.
 */

import { KROGER_CART_HOSTS } from "./krogerBanners.js";

const WALMART_HOSTS = new Set(["walmart.com", "www.walmart.com"]);

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "";
  return `$${amount.toFixed(2)}`;
}

/** Allow only https Kroger-family /cart URLs or walmart.com hosts. */
export function allowedHandoffHref(url) {
  try {
    const parsed = new URL(String(url || ""));
    if (parsed.protocol !== "https:") return "";
    if (parsed.username || parsed.password) return "";
    if (KROGER_CART_HOSTS.has(parsed.hostname) && parsed.pathname === "/cart") {
      return `https://${parsed.hostname}/cart`;
    }
    if (WALMART_HOSTS.has(parsed.hostname)) return parsed.href;
  } catch {
    /* reject malformed or non-URL values such as javascript:alert(1) */
  }
  return "";
}

/** Split a typed or pasted list into grocery lines. */
export function splitListInput(text) {
  return String(text || "")
    .split(/[\n,;]+/)
    .map((part) => part.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").replace(/\s+/g, " ").trim())
    .filter((part) => part.length > 0 && part.length <= 80)
    .slice(0, 40);
}

export function listCompareCta({ total, savings } = {}) {
  const amount = Number(total);
  const priced = Number.isFinite(amount) && amount > 0 ? money(amount) : "";
  const save = Number(savings);
  const saveBit = Number.isFinite(save) && save > 0.009 ? ` · Save ${money(save)}` : "";
  if (!priced) return "Compare Stores →";
  return `Compare Stores · Est. ${priced}${saveBit} →`;
}

export function sendItemsToCartLabel(count, bannerName) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const name = String(bannerName || "Kroger").trim() || "Kroger";
  const noun = n === 1 ? "item" : "items";
  return `Send ${n} ${noun} to ${name} Cart`;
}

export function openItemsInWalmartLabel(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const noun = n === 1 ? "item" : "items";
  return `Open ${n} ${noun} in Walmart Cart`;
}

export function addedToBannerCartCopy(count, bannerName) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const name = String(bannerName || "Kroger").trim() || "Kroger";
  const noun = n === 1 ? "item" : "items";
  return `${n} ${noun} added to your ${name} cart`;
}

export function compareSegmentHtml({ mode, splitStops, splitSave, singleWins } = {}) {
  const stops = Math.max(1, Math.floor(Number(splitStops) || 2));
  const save = Number(splitSave);
  const saveLabel = Number.isFinite(save) && save > 0.009 ? `Save ${money(save)}` : "";
  const splitPressed = mode !== "single";
  const singlePressed = mode === "single";
  const splitHint = saveLabel
    ? `<span class="compare-save">${escapeHtml(saveLabel)}</span>`
    : `<span class="compare-save muted">${stops} store${stops === 1 ? "" : "s"}</span>`;
  const singleHint = singleWins
    ? `<span class="compare-save muted">Already cheapest</span>`
    : `<span class="compare-save muted">One stop</span>`;
  return `<section class="compare-segments" role="tablist" aria-label="Trip type">
    <button type="button" role="tab" data-plan-mode="spread" aria-pressed="${splitPressed ? "true" : "false"}" aria-selected="${splitPressed ? "true" : "false"}">
      <strong>Cheapest Split (${stops} store${stops === 1 ? "" : "s"})</strong>
      ${splitHint}
    </button>
    <button type="button" role="tab" data-plan-mode="single" aria-pressed="${singlePressed ? "true" : "false"}" aria-selected="${singlePressed ? "true" : "false"}">
      <strong>1 Store Only</strong>
      ${singleHint}
    </button>
  </section>`;
}

function compareLineHtml(splitTotal, singleTotal, store) {
  const splitMoney = money(splitTotal);
  const singleMoney = money(singleTotal);
  if (!splitMoney || !singleMoney) return "";
  return `<p class="compare-hero-line">Split ${escapeHtml(splitMoney)} vs. everything at ${escapeHtml(store)} ${escapeHtml(singleMoney)}</p>`;
}

export function compareHeroHtml({
  mode,
  splitWins,
  savings,
  singleName,
  splitTotal,
  singleTotal,
  savedCopy,
} = {}) {
  const save = Number(savings);
  const savesMoney = Number.isFinite(save) && save > 0.009;
  const store = String(singleName || "One store").trim() || "One store";
  const compareLine = compareLineHtml(splitTotal, singleTotal, store);
  const chosenSingle = mode === "single";
  let calloutText = "";
  if (chosenSingle && savesMoney) {
    calloutText = `Switch to split to save ${money(save)}`;
  } else if (chosenSingle) {
    calloutText = "One store already matches the split total.";
  } else if (savedCopy && !/^You saved /.test(savedCopy) && !/^Save \$/.test(savedCopy)) {
    calloutText = savedCopy;
  }
  const callout = calloutText ? `<p class="savings-callout" role="status">${escapeHtml(calloutText)}</p>` : "";

  if (chosenSingle && savesMoney) {
    const totalBit = money(singleTotal);
    return `<section class="compare-hero compare-hero-calm" data-compare-hero="single-choice">
      <p class="compare-hero-kicker">1 store only</p>
      <h2>Single-store total at ${escapeHtml(store)}${totalBit ? `: ${escapeHtml(totalBit)}` : ""}</h2>
      ${compareLine}
      ${callout}
    </section>`;
  }

  if (savesMoney && (splitWins !== false || !chosenSingle) && !chosenSingle) {
    return `<section class="compare-hero" data-compare-hero="split">
      <p class="compare-hero-kicker">Split trip</p>
      <h2>Save ${escapeHtml(money(save))} by splitting stores</h2>
      <p class="muted">Each item goes to the cheaper nearby store.</p>
      ${compareLine}
    </section>`;
  }

  return `<section class="compare-hero compare-hero-calm" data-compare-hero="single">
    <p class="compare-hero-kicker">One store</p>
    <h2>1 store is already cheapest</h2>
    <p class="muted">${escapeHtml(store)} already covers this list at the lowest total.</p>
    ${compareLine}
    ${callout}
  </section>`;
}

export function handoffStatusHtml(status) {
  if (!status || !status.kind) return "";
  const title = escapeHtml(status.title || "");
  const body = escapeHtml(status.body || "");
  const actions = (status.actions || [])
    .map((action) => {
      const label = escapeHtml(action.label || "");
      const kind = escapeHtml(action.kind || "ghost");
      const cls = kind === "primary" ? "primary" : "ghost";
      const href = action.href ? allowedHandoffHref(action.href) : "";
      if (href) {
        return `<a class="${cls} handoff-status-btn" href="${escapeHtml(href)}" rel="noopener" data-handoff-action="${escapeHtml(action.id || "")}">${label}</a>`;
      }
      if (action.href) {
        return `<span class="${cls} handoff-status-btn" data-handoff-action="${escapeHtml(action.id || "")}">${label}</span>`;
      }
      return `<button type="button" class="${cls} handoff-status-btn" data-handoff-action="${escapeHtml(action.id || "")}">${label}</button>`;
    })
    .join("");
  return `<section id="handoff-status" class="handoff-status" data-handoff-kind="${escapeHtml(status.kind)}" role="status">
    <div class="handoff-status-copy">
      <h2>${title}</h2>
      ${body ? `<p>${body}</p>` : ""}
    </div>
    <div class="handoff-status-actions">${actions}</div>
  </section>`;
}

export function instoreHeaderHtml({ checked, total, subtotal } = {}) {
  const done = Math.max(0, Math.floor(Number(checked) || 0));
  const all = Math.max(0, Math.floor(Number(total) || 0));
  const pct = all > 0 ? Math.round((done / all) * 100) : 0;
  const moneyLabel = money(subtotal);
  return `<header class="instore-head">
    <button type="button" class="ghost instore-back" data-instore-back="1">Back</button>
    <div class="instore-progress-copy">
      <p class="instore-kicker">In-store</p>
      <p class="instore-count">${done} of ${all} checked${moneyLabel ? ` · ${escapeHtml(moneyLabel)}` : ""}</p>
    </div>
    <button type="button" class="primary instore-done" data-complete-trip="1">Done Shopping</button>
  </header>
  <div class="instore-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="${done}" aria-label="Checked items">
    <span style="width:${pct}%"></span>
  </div>`;
}

export const LIST_STARTERS = ["bananas", "milk", "eggs", "bread", "chicken"];

export function listStarterHtml() {
  return `<div class="starter-row" id="list-starters">
    <button type="button" data-list-starter="bananas">Bananas</button>
    <button type="button" data-list-starter="milk">Milk</button>
    <button type="button" data-list-starter="eggs">Eggs</button>
    <button type="button" data-list-starter="bread">Bread</button>
  </div>`;
}
