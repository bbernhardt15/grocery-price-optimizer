/**
 * Pick a catalog match without opening the store site in a new tab.
 */

import { armSheetHistory } from "./sheetHistory.js";
import { withServiceZip } from "./serviceArea.js";

function escapeText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * One browse on the shared queue. Callers pass the app's fetchBrowse so this
 * search shares the cap, the URL dedupe, and the 503 backoff.
 * @param {string} url
 * @param {(url: string, options?: object, timeout?: number) => Promise<Response>} fetchBrowse
 */
export function requestMatchBrowse(url, fetchBrowse) {
  if (typeof fetchBrowse !== "function") {
    throw new TypeError("Match search needs the shared browse queue.");
  }
  return fetchBrowse(url);
}

export const MATCH_SEARCH_TIMEOUT_MS = 8000;
export const MATCH_SEARCH_TIMEOUT = "Search took too long. Try again.";
export const MATCH_SEARCH_EMPTY = "No matches in Grocery Gitter for that name.";

/** A 503 or a dropped search keeps the rows already on screen and offers another try. */
export function matchBusyView(previous) {
  const rows = Array.isArray(previous) ? previous : [];
  return {
    rows,
    retry: true,
    status: rows.length
      ? "The aisle is busy. These matches are still here."
      : "The aisle is busy. Try this search again.",
  };
}

/** The food word, without the store or a single flavor, so every matching product can show. */
export function matchBrowseQuery(name) {
  const text = String(name || "").replace(/\s+/g, " ").trim();
  const type = text.match(/\b(parmesan|mozzarella|cheddar|provolone|eggs?|milk|butter|yogurt|bacon|bread)\b/i);
  if (type) {
    const word = type[1].toLowerCase();
    return word === "egg" ? "eggs" : word;
  }
  return text
    .replace(/\b(kroger|walmart|target|aldi|simple truth|great value|good & gather)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const EGG_EXCLUDE =
  /\b(pulp|paper material|egg cartons?|empty carton|packaging|egg rings?|egg cookers?|easter eggs?|plastic eggs?|egg dyes?|egg holders?)\b/i;
const REAL_EGG = /\b(eggs?|eggland|egg beaters|eggbeaters)\b/i;

function itemText(item) {
  return `${item?.name || ""} ${item?.catalogName || ""} ${item?.familyName || ""}`;
}

/** Packaging and novelty eggs leave an egg search. A real egg sold in a carton stays. */
export function isEggSearchReject(item, query) {
  if (!/\beggs?\b/i.test(String(query || ""))) return false;
  const text = itemText(item);
  const category = `${item?.departmentName || ""} ${item?.departmentId || ""} ${item?.category || ""} ${item?.aisle || ""}`.toLowerCase();
  if (EGG_EXCLUDE.test(text)) return true;
  const household = /\b(household|gadget|storage|party|seasonal|kitchen)\b/.test(category);
  if (household && !REAL_EGG.test(text)) return true;
  if (/\b(carton|container|tray)\b/i.test(text) && !REAL_EGG.test(text)) return true;
  if (/\b(iphone|vitamin|tablet)\b/i.test(text) && !REAL_EGG.test(text)) return true;
  return false;
}

export const UNAVAILABLE_MATCH = "Not currently available at your stores.";

function queryWords(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && word.length > 1 && !/^(the|and|for|with|of|at)$/.test(word));
}

/** A generic egg search, including the word matchBrowseQuery sends to the catalog. */
export function isGenericEggQuery(query) {
  const text = String(query || "").toLowerCase().replace(/\s+/g, " ").trim();
  return /^(?:large\s+|white\s+|grade\s*a\s+)*eggs?$/.test(text);
}

/** The store's own large white dozen, not a name-brand or brown egg. */
export function isHouseEggStaple(item, storeName) {
  const store = String(storeName || "").toLowerCase();
  const brand = store.includes("walmart") ? "great value" : store.includes("kroger") ? "kroger" : "";
  if (!brand) return false;
  const hay = `${item?.brand || ""} ${item?.name || ""} ${item?.familyName || ""} ${item?.sizeLabel || ""}`.toLowerCase();
  if (!hay.includes(brand) || !/\beggs?\b/.test(hay)) return false;
  if (/\b(brown|organic|cage|jumbo|medium)\b/.test(hay)) return false;
  return /\blarge\b/.test(hay) && /\bwhite\b/.test(hay) && /\b12\b/.test(hay);
}

/** How closely a shelf row matches the words the shopper typed. */
export function foodMatchScore(item, phrase, storeName = "") {
  const want = queryWords(phrase);
  const hay = `${item?.brand || ""} ${item?.name || ""} ${item?.familyName || ""} ${item?.sizeLabel || ""} ${item?.flavorLabel || ""}`.toLowerCase();
  let score = 0;
  for (const word of want) if (hay.includes(word)) score += 2;
  if (/\b(kroger|great value)\b/.test(String(phrase || "").toLowerCase()) && /\b(kroger|great value)\b/.test(hay)) score += 4;
  if (/\blarge\b/.test(hay) && /\blarge\b/.test(String(phrase || "").toLowerCase())) score += 3;
  if (/\bwhite\b/.test(hay) && /\bwhite\b/.test(String(phrase || "").toLowerCase())) score += 3;
  if (/\bgrade\s*a\b/.test(hay) && /\bgrade\s*a\b/.test(String(phrase || "").toLowerCase())) score += 3;
  if (/\b12\b/.test(String(phrase || "")) && /\b12\b/.test(hay)) score += 2;
  if (isGenericEggQuery(phrase) && isHouseEggStaple(item, storeName)) score += 40;
  return score;
}

/** A broader search when the exact name is missing from the catalog. */
export function similarQueries(name) {
  const text = String(name || "").toLowerCase();
  const extra = [];
  if (/\blysol\b/.test(text)) extra.push("disinfectant", "cleaner");
  if (/\b(tide|detergent|pods)\b/.test(text)) extra.push("laundry detergent");
  if (/\b(coke|coca)\b/.test(text)) extra.push("soda");
  const words = queryWords(text).filter((word) => !/^(kroger|walmart|large|white|grade|eggs?|size)$/.test(word));
  if (words.length) extra.push(words[0]);
  return [...new Set(extra)].slice(0, 2);
}

/** Drop non-egg rows, then prefer the typed staple, then flavor, then size. */
export function rankFoodMatches(items, query, phrase = "", storeName = "") {
  const ask = String(query || "").toLowerCase();
  const hint = String(phrase || query || "");
  const store = String(storeName || "");
  const eggs = /\beggs?\b/.test(`${ask} ${hint.toLowerCase()}`);
  const kept = (items || []).filter((item) => !isEggSearchReject(item, eggs ? `${ask} eggs` : ask));
  const sizeCount = (item) => {
    const label = `${item?.sizeLabel || ""} ${item?.totalSize || ""} ${item?.name || ""}`;
    const match = label.match(/(\d+)\s*(?:ct|count|pk|pack)\b/i);
    return match ? Number(match[1]) : 0;
  };
  return kept
    .map((item, index) => ({ item, index, score: foodMatchScore(item, hint, store) }))
    .sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      const aText = `${a.item?.name || ""} ${a.item?.familyName || ""}`.toLowerCase();
      const bText = `${b.item?.name || ""} ${b.item?.familyName || ""}`.toLowerCase();
      if (eggs) {
        const aFood = REAL_EGG.test(aText) && !EGG_EXCLUDE.test(aText) ? 0 : 1;
        const bFood = REAL_EGG.test(bText) && !EGG_EXCLUDE.test(bText) ? 0 : 1;
        if (aFood !== bFood) return aFood - bFood;
      }
      const flavor = String(a.item?.flavorLabel || a.item?.variantLabel || "").localeCompare(String(b.item?.flavorLabel || b.item?.variantLabel || ""));
      if (flavor) return flavor;
      const size = sizeCount(a.item) - sizeCount(b.item);
      if (size) return size;
      return a.index - b.index;
    })
    .map((row) => row.item);
}

const STORE_BRAND = /^(great value|kroger|simple truth|good & gather|marketside|equate)$/i;

function cleanLabel(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function looksLikeSize(value) {
  return /^\d|\b(?:ct|count|pk|pack|oz|fl oz|lb|gal|ml)\b/i.test(value);
}

function withoutSize(name, size) {
  if (!size) return name;
  const escaped = size.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return name.replace(new RegExp(`[,\\s]*${escaped}$`, "i"), "").replace(/,\s*$/, "").trim();
}

/** "Coke Cherry" reads as "Cherry Coke". A name that already leads with the flavor stays. */
function flavorFirst(name, flavor) {
  const product = name.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  const taste = flavor.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  if (!taste) return product;
  const lower = product.toLowerCase();
  const tasteLower = taste.toLowerCase();
  if (lower === tasteLower || lower.startsWith(`${tasteLower} `)) return product;
  if (lower.endsWith(` ${tasteLower}`)) {
    const noun = product.slice(0, product.length - taste.length).replace(/,\s*$/, "").trim();
    return `${taste} ${noun}`.replace(/\s+/g, " ").trim();
  }
  if (lower.includes(tasteLower)) return product;
  return `${taste} ${product}`.replace(/\s+/g, " ").trim();
}

/** Flavor, then the product, then the pack size. No comma before the size. */
export function productDisplayName(tile, variant) {
  const raw = cleanLabel(variant?.familyName || tile?.familyName || variant?.name || tile?.name || "Item");
  const flavorLabel = cleanLabel(variant?.flavorLabel || tile?.flavorLabel || "");
  const variantLabel = cleanLabel(variant?.variantLabel || "");
  const flavor = flavorLabel || (variantLabel && !looksLikeSize(variantLabel) ? variantLabel : "");
  const size = cleanLabel(variant?.sizeLabel || tile?.sizeLabel || variant?.label || (looksLikeSize(variantLabel) ? variantLabel : ""));
  let base = flavorFirst(withoutSize(raw, size), flavor);
  if (flavor && !/\bdiet\b/i.test(flavor)) base = base.replace(/\bdiet\b/gi, " ");
  const seen = new Set();
  base = base
    .split(/\s+/)
    .filter((word) => {
      const key = word.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!key || key === "pop" || key === "regular") return false;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(" ");
  const brand = cleanLabel(variant?.brand || tile?.brand || "");
  if (brand && STORE_BRAND.test(brand) && !base.toLowerCase().includes(brand.toLowerCase())) base = `${brand} ${base}`;
  if (size && !base.toLowerCase().includes(size.toLowerCase())) return `${base} ${size}`.replace(/\s+/g, " ").trim();
  return base;
}

export function mountMatchSheet(deps) {
  if (!deps || typeof document === "undefined" || document.getElementById("match-sheet")) {
    return document.getElementById("match-sheet") ? { open() {} } : null;
  }
  const dialog = document.createElement("dialog");
  dialog.id = "match-sheet";
  dialog.className = "sheet match-sheet";
  dialog.setAttribute("aria-labelledby", "match-title");
  dialog.innerHTML = `<form class="sheet-body" id="match-form">
      <div class="list-head">
        <h2 id="match-title" tabindex="-1">Find a match</h2>
        <button type="button" class="text-btn" id="match-close">Close</button>
      </div>
      <p id="match-lead" class="muted"></p>
      <div id="match-results" class="match-results"></div>
    </form>`;
  document.body.appendChild(dialog);
  const history = armSheetHistory(dialog);
  const products = new Map();
  let query = "";
  let storeName = "";
  let shown = [];

  function rowHtml(rows) {
    return rows
      .map((row) => {
        const id = String(row.id || "");
        const label = String(row.label || "Item");
        const price = row.price ? `<span class="muted">${escapeText(row.price)}</span>` : "";
        const store = escapeText(row.store || "");
        const starred = row.starred ? "true" : "false";
        const card = `<article class="match-card"><button type="button" class="fav-star match-star" data-match-favorite="${escapeText(id)}" data-match-store="${store}" aria-pressed="${starred}" aria-label="${row.starred ? "Unfavorite" : "Favorite"} ${escapeText(label)}">★</button><button type="button" class="ghost match-pick" data-match-pick="${escapeText(id)}" data-match-store="${store}"><span>${escapeText(label)}</span>${price}</button><button type="button" class="text-btn match-wrong" data-match-wrong="${escapeText(id)}" data-match-store="${store}">Wrong product</button></article>`;
        const flagged = flagTarget && String(flagTarget.id) === id && String(flagTarget.store || "") === String(row.store || "");
        return flagged ? `${card}${flagPanelHtml()}` : card;
      })
      .join("");
  }

  function paint(rows, message, { retry = false, busy = false } = {}) {
    const host = dialog.querySelector("#match-results");
    if (!host) return;
    const list = rowHtml(rows);
    const spinner = busy ? `<span class="match-spinner" aria-hidden="true"></span>` : "";
    const note = message ? `<p class="muted match-status" role="status">${spinner}${escapeText(message)}</p>` : "";
    const again = retry ? `<button type="button" class="ghost" data-match-retry>Try this search again</button>` : "";
    if (!list && !note && !again) {
      host.innerHTML = `<p class="muted" role="status">${escapeText(UNAVAILABLE_MATCH)}</p>`;
      return;
    }
    const status = !flagTarget && flagStatus ? `<p class="muted match-wrong-status" role="status">${escapeText(flagStatus)}</p>` : "";
    host.innerHTML = `${status}${list}${note}${again}`;
    const panel = dialog.querySelector("#match-wrong-panel");
    if (panel instanceof HTMLElement) panel.scrollIntoView({ block: "nearest" });
  }

  let flagTarget = null;
  let flagStatus = "";

  function flagPanelHtml() {
    if (!flagTarget) return "";
    const label = escapeText(flagTarget.label || "this match");
    return `<div class="match-wrong-panel" id="match-wrong-panel">
      <p class="muted">Flag ${label} as the wrong product. A short note is optional.</p>
      <label class="match-wrong-note">Note
        <input id="match-flag-note" name="note" maxlength="140" autocomplete="off" placeholder="Optional, 140 characters">
      </label>
      <div class="match-wrong-actions">
        <button type="button" class="ghost" data-match-flag-send>Send flag</button>
        <button type="button" class="text-btn" data-match-flag-cancel>Cancel</button>
      </div>
    </div>`;
  }

  function savedZip() {
    try {
      return localStorage.getItem("gg-zip") || "";
    } catch {
      return "";
    }
  }

  async function sendWrongProduct(note) {
    if (!flagTarget) return;
    const product = products.get(flagTarget.id);
    const apiUrl = deps.apiUrl || ((path) => path);
    const payload = {
      query,
      productName: String(product?.name || flagTarget.label || ""),
      upc: String(product?.upc || ""),
      productId: String(product?.id || flagTarget.id || ""),
      store: String(flagTarget.store || storeName || ""),
      note: String(note || "").slice(0, 140),
      zip: savedZip(),
    };
    flagStatus = "Sending…";
    paint(shown, "");
    try {
      const response = await fetch(apiUrl("/api/catalog/wrong-product"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status === 429) {
        flagStatus = "Too many flags just now. Try again in a little while.";
      } else if (!response.ok) {
        flagStatus = "Could not send that flag. Try again.";
      } else {
        flagStatus = "Thanks. We'll review this match.";
        flagTarget = null;
      }
    } catch {
      flagStatus = "Could not send that flag. Try again.";
    }
    paint(shown, "");
  }

  function offerFor(item, store) {
    const offers = Array.isArray(item?.offers) ? item.offers : item?.bestOffer ? [item.bestOffer] : [];
    const wanted = String(store || "").trim().toLowerCase();
    if (!wanted) {
      const price = Number(item?.bestOffer?.price ?? item?.price);
      return { store: String(item?.bestOffer?.storeName || ""), price };
    }
    const hit = offers.find((offer) => String(offer?.storeName || "").trim().toLowerCase() === wanted);
    if (!hit) return null;
    return { store: String(hit.storeName || store), price: Number(hit.price) };
  }

  function showBusy(previous) {
    const busy = matchBusyView(previous);
    shown = busy.rows;
    paint(shown, busy.status, { retry: true });
  }

  async function search(name) {
    const where = storeName ? ` at ${storeName}` : "";
    const kept = shown.slice();
    if (kept.length) paint(kept, `Searching Grocery Gitter${where}…`, { busy: true });
    else paint([], `Searching Grocery Gitter${where}…`, { busy: true });
    const apiUrl = deps.apiUrl || ((path) => path);
    let saved = "";
    try {
      saved = localStorage.getItem("gg-zip") || "";
    } catch {
      saved = "";
    }
    const browseQuery = matchBrowseQuery(name) || name;
    const specific = String(name || "").replace(/\s+/g, " ").trim();
    const asks = [...new Set([specific, browseQuery].filter(Boolean))];
    if (!withServiceZip(`/api/catalog/browse?q=${encodeURIComponent(asks[0] || browseQuery)}&limit=48`, saved)) {
      paint([], "Add a ZIP to see store prices.");
      shown = [];
      return;
    }
    function rowsFrom(items) {
      const rows = [];
      for (const item of items) {
        const id = String(item?.id || item?.defaultVariantId || "");
        if (!id) continue;
        products.set(id, item);
        const named = productDisplayName(item, item);
        const brand = String(item.brand || "").trim();
        const titled = brand && !named.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${named}` : named;
        const offers = storeName
          ? [offerFor(item, storeName) || offerFor(item, "")].filter(Boolean)
          : (Array.isArray(item.offers) ? item.offers : [])
              .map((offer) => ({ store: String(offer?.storeName || ""), price: Number(offer?.price) }))
              .filter((offer) => offer.store);
        const choices = offers.length ? offers : [offerFor(item, "") || { store: "", price: Number(item.bestOffer?.price ?? item.price) }];
        for (const offer of choices) {
          const price = Number(offer?.price);
          const where = offer?.store || "";
          rows.push({
            id,
            label: where && !storeName ? `${titled} · ${where}` : titled,
            price: Number.isFinite(price) && price > 0 ? `$${price.toFixed(2)}` : "",
            store: where || storeName,
            starred: Boolean(deps.isStarred?.(item, titled)),
          });
        }
      }
      return rows;
    }
    async function loadAsk(ask) {
      const priced = withServiceZip(`/api/catalog/browse?q=${encodeURIComponent(ask)}&limit=48`, saved);
      if (!priced) return { missingZip: true, items: [] };
      const response = await requestMatchBrowse(apiUrl(priced), deps.fetchBrowse);
      if (!response.ok) return { busy: true, items: [] };
      const body = await response.json().catch(() => ({}));
      return { items: Array.isArray(body.items) ? body.items : [] };
    }
    const timeoutMs = Number(deps.searchTimeoutMs) > 0 ? Number(deps.searchTimeoutMs) : MATCH_SEARCH_TIMEOUT_MS;
    const startedAt = Date.now();
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
    }, timeoutMs);
    const expired = () => timedOut || Date.now() >= startedAt + timeoutMs;
    const loadAskTimed = (ask) =>
      Promise.race([
        loadAsk(ask),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("timeout")), Math.max(250, timeoutMs - (Date.now() - startedAt)))),
      ]);
    try {
      const merged = new Map();
      for (const ask of asks) {
        if (expired()) throw new Error("timeout");
        const loaded = await loadAskTimed(ask);
        if (loaded.busy && !merged.size) {
          showBusy(kept);
          return;
        }
        for (const item of loaded.items || []) {
          const id = String(item?.id || item?.defaultVariantId || "");
          if (id && !merged.has(id)) merged.set(id, item);
        }
      }
      const items = rankFoodMatches([...merged.values()], browseQuery || name, specific, storeName);
      products.clear();
      const rows = rowsFrom(items);
      if (!rows.length) {
        const ideas = similarQueries(specific);
        const suggested = [];
        for (const ask of ideas) {
          if (expired()) break;
          const loaded = await loadAskTimed(ask);
          const more = rankFoodMatches(loaded.items || [], ask, ask).slice(0, 4);
          suggested.push(...rowsFrom(more));
          if (suggested.length) break;
        }
        shown = suggested;
        paint(suggested, suggested.length ? `${UNAVAILABLE_MATCH} Similar items:` : MATCH_SEARCH_EMPTY, { retry: !suggested.length });
        return;
      }
      shown = rows;
      paint(rows, "");
    } catch (error) {
      const timeout = timedOut || (error instanceof Error && error.message === "timeout");
      if (timeout) {
        shown = kept;
        paint(kept, MATCH_SEARCH_TIMEOUT, { retry: true });
        return;
      }
      showBusy(kept);
    } finally {
      window.clearTimeout(timer);
    }
  }

  let returnScroll = 0;
  function holdPageScroll() {
    window.scrollTo(0, returnScroll);
  }
  function open(name, store) {
    returnScroll = window.scrollY || 0;
    query = String(name || "").replace(/\s+/g, " ").trim();
    storeName = String(store || "").replace(/\s+/g, " ").trim();
    const title = dialog.querySelector("#match-title");
    const lead = dialog.querySelector("#match-lead");
    if (title) title.textContent = query ? `Find a match for ${query}` : "Find a match";
    if (lead) {
      lead.textContent = storeName
        ? `Pick a ${storeName} price for ${query || "this item"}. It is added to the ${storeName} cart in Grocery Gitter, not the other store.`
        : query
          ? `Pick one to add ${query} here. This stays in Grocery Gitter.`
          : "Pick a product. This stays in Grocery Gitter.";
    }
    if (!dialog.open) dialog.showModal();
    holdPageScroll();
    history.push();
    if (title instanceof HTMLElement) title.focus({ preventScroll: true });
    let ticks = 0;
    const pin = () => {
      if (!dialog.open) return;
      holdPageScroll();
      if (ticks++ < 10) requestAnimationFrame(pin);
    };
    pin();
    flagTarget = null;
    flagStatus = "";
    if (query) void search(query);
    else paint([], "Type isn't needed. Close this and try the item again.");
  }

  dialog.querySelector("#match-close")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const retry = event.target instanceof Element ? event.target.closest("[data-match-retry]") : null;
    if (retry) {
      event.preventDefault();
      if (query) void search(query);
      return;
    }
    const sendFlag = event.target instanceof Element ? event.target.closest("[data-match-flag-send]") : null;
    if (sendFlag) {
      event.preventDefault();
      const note = dialog.querySelector("#match-flag-note");
      const value = note instanceof HTMLInputElement ? note.value : "";
      void sendWrongProduct(value);
      return;
    }
    const cancelFlag = event.target instanceof Element ? event.target.closest("[data-match-flag-cancel]") : null;
    if (cancelFlag) {
      event.preventDefault();
      flagTarget = null;
      flagStatus = "";
      paint(shown, "");
      return;
    }
    const wrong = event.target instanceof Element ? event.target.closest("[data-match-wrong]") : null;
    if (wrong) {
      event.preventDefault();
      const id = wrong.getAttribute("data-match-wrong") || "";
      const row = shown.find((item) => String(item.id) === id && String(item.store || "") === String(wrong.getAttribute("data-match-store") || ""));
      flagTarget = {
        id,
        store: wrong.getAttribute("data-match-store") || storeName,
        label: row?.label || products.get(id)?.name || "this match",
      };
      flagStatus = "";
      paint(shown, "");
      const note = dialog.querySelector("#match-flag-note");
      if (note instanceof HTMLElement) note.focus({ preventScroll: true });
      return;
    }
    const favorite = event.target instanceof Element ? event.target.closest("[data-match-favorite]") : null;
    if (favorite) {
      event.preventDefault();
      const product = products.get(favorite.getAttribute("data-match-favorite") || "");
      if (!product) return;
      const on = Boolean(deps.onStar?.(product));
      favorite.setAttribute("aria-pressed", on ? "true" : "false");
      favorite.setAttribute("aria-label", `${on ? "Unfavorite" : "Favorite"} ${favorite.getAttribute("aria-label")?.replace(/^(?:Unfavorite|Favorite)\s+/, "") || "item"}`);
      return;
    }
    const target = event.target instanceof Element ? event.target.closest("[data-match-pick]") : null;
    if (!target) return;
    event.preventDefault();
    const product = products.get(target.getAttribute("data-match-pick") || "");
    const pickedStore = target.getAttribute("data-match-store") || storeName;
    if (product) deps.onPick?.(product, query, pickedStore, { favorite: false });
    dialog.close();
  });
  dialog.addEventListener("close", () => {
    products.clear();
    shown = [];
    flagTarget = null;
    flagStatus = "";
    const pin = () => {
      if (dialog.open) return;
      holdPageScroll();
    };
    pin();
    requestAnimationFrame(pin);
    window.setTimeout(pin, 0);
    window.setTimeout(pin, 50);
    window.setTimeout(pin, 150);
    window.setTimeout(pin, 400);
  });
  return { open };
}
