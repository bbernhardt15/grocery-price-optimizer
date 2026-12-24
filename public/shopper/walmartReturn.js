/**
 * Walmart's add-to-cart link does not report what landed.
 * After the shopper comes back, they check the lines that made it.
 * Skip and Dismiss leave the trip unmarked.
 */

export const WALMART_CART_KEY = "gg-walmart-cart";
export const WALMART_CART_MAX_AGE_MS = 30 * 60 * 1000;

function escapeText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function numericWalmartId(item) {
  if (item?.priceSource === "weekly_ad" || item?.priceSource === "seed") return "";
  const id = String(item?.productId || item?.itemId || "").trim();
  if (!/^\d+$/.test(id) || /^\d{12,14}$/.test(id)) return "";
  return id;
}

function lineIdOf(item, index) {
  const lineId = String(item?.lineId || "").trim();
  if (lineId) return lineId;
  const itemId = numericWalmartId(item);
  if (itemId) return `walmart:${itemId}`;
  const name = String(item?.name || item?.query || "item").trim() || "item";
  return `walmart:${index}:${name}`;
}

function cleanName(item) {
  return String(item?.name || item?.query || "Item").replace(/\s+/g, " ").trim() || "Item";
}

/**
 * Lines the Walmart cart link actually sends. Missing numeric ids stay off.
 * @param {{ items?: object[] } | object[] | null | undefined} storeOrItems
 */
export function walmartSentLines(storeOrItems) {
  const items = Array.isArray(storeOrItems) ? storeOrItems : storeOrItems?.items || [];
  const lines = [];
  items.forEach((item, index) => {
    const itemId = numericWalmartId(item);
    if (!itemId) return;
    const quantity = Math.max(1, Math.floor(Number(item?.quantity) || 1));
    lines.push({
      id: lineIdOf(item, index),
      lineId: String(item?.lineId || "").trim(),
      itemId,
      name: cleanName(item),
      quantity,
    });
  });
  return lines;
}

/** Names left off the cart link because they have no numeric Walmart item id. */
export function walmartUnsentNames(storeOrItems) {
  const items = Array.isArray(storeOrItems) ? storeOrItems : storeOrItems?.items || [];
  return items
    .filter((item) => !numericWalmartId(item))
    .map((item) => cleanName(item))
    .filter(Boolean);
}

function cleanLines(lines) {
  return (Array.isArray(lines) ? lines : [])
    .map((line, index) => {
      const itemId = numericWalmartId(line) || String(line?.itemId || "").trim();
      const name = cleanName(line);
      if (!name) return null;
      return {
        id: String(line?.id || lineIdOf(line, index)),
        lineId: String(line?.lineId || "").trim(),
        itemId,
        name,
        quantity: Math.max(1, Math.floor(Number(line?.quantity) || 1)),
      };
    })
    .filter(Boolean);
}

function cleanIds(ids) {
  return [...new Set((Array.isArray(ids) ? ids : []).map((id) => String(id || "").trim()).filter(Boolean))];
}

/**
 * @param {{ lines?: object[], unsent?: string[], url?: string, at?: number, status?: string, added?: string[], skipped?: string[], deferred?: boolean, left?: boolean }} input
 */
export function walmartCartRecord(input = {}, at = Date.now()) {
  const status = input.status === "confirmed" || input.status === "deferred" ? input.status : "pending";
  return {
    status,
    at: Number(input.at) || Number(at) || Date.now(),
    url: String(input.url || "").trim(),
    lines: cleanLines(input.lines),
    unsent: (Array.isArray(input.unsent) ? input.unsent : []).map((name) => String(name || "").trim()).filter(Boolean),
    added: cleanIds(input.added),
    skipped: cleanIds(input.skipped),
    deferred: input.deferred === true || status === "deferred",
    left: input.left === true,
  };
}

/** @param {{ setItem?: (key: string, value: string) => void } | null | undefined} storage */
export function writeWalmartCart(storage, record) {
  if (!storage?.setItem || !record) return false;
  try {
    storage.setItem(WALMART_CART_KEY, JSON.stringify(walmartCartRecord(record, record.at)));
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {{ getItem?: (key: string) => string | null } | null | undefined} storage
 * @param {number} [now]
 */
export function readWalmartCart(storage, now = Date.now()) {
  if (!storage?.getItem) return null;
  try {
    const parsed = JSON.parse(storage.getItem(WALMART_CART_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return null;
    const record = walmartCartRecord(parsed, parsed.at);
    if (!record.at || now - record.at > WALMART_CART_MAX_AGE_MS) return null;
    if (!record.lines.length) return null;
    return record;
  } catch {
    return null;
  }
}

/** @param {{ removeItem?: (key: string) => void } | null | undefined} storage */
export function clearWalmartCart(storage) {
  if (!storage?.removeItem) return;
  try {
    storage.removeItem(WALMART_CART_KEY);
  } catch {
    /* private browsing */
  }
}

/**
 * Save the lines that left for Walmart. A new handoff replaces the last check.
 * @param {{ setItem?: Function } | null | undefined} storage
 * @param {{ lines?: object[], url?: string, at?: number }} input
 */
export function saveWalmartCartHandoff(storage, input = {}) {
  const record = walmartCartRecord({
    ...input,
    status: "pending",
    added: [],
    skipped: [],
    deferred: false,
    left: false,
  });
  if (!record.lines.length) return null;
  writeWalmartCart(storage, record);
  return record;
}

/** Mark that the shopper actually left the page. */
export function markWalmartCartLeft(storage, now = Date.now()) {
  const record = readWalmartCart(storage, now);
  if (!record || record.status === "confirmed") return record;
  const next = { ...record, left: true };
  writeWalmartCart(storage, next);
  return next;
}

/**
 * Checked ids landed. Every other sent line is skipped.
 * @param {{ getItem?: Function, setItem?: Function } | null | undefined} storage
 * @param {string[]} addedIds
 */
export function confirmWalmartCart(storage, addedIds, now = Date.now()) {
  const record = readWalmartCart(storage, now);
  if (!record) return null;
  const wanted = new Set(cleanIds(addedIds));
  const added = [];
  const skipped = [];
  for (const line of record.lines) {
    if (wanted.has(line.id) || (line.lineId && wanted.has(line.lineId))) added.push(line.id);
    else skipped.push(line.id);
  }
  const next = walmartCartRecord({
    ...record,
    status: "confirmed",
    added,
    skipped,
    deferred: false,
    left: true,
  });
  writeWalmartCart(storage, next);
  return next;
}

/**
 * Skip and Dismiss keep the pending lines and do not mark added or skipped.
 * @param {"skip" | "dismiss"} [_choice]
 */
export function deferWalmartCart(storage, _choice = "dismiss", now = Date.now()) {
  const record = readWalmartCart(storage, now);
  if (!record || record.status === "confirmed") return record;
  const next = walmartCartRecord({
    ...record,
    status: "deferred",
    added: [],
    skipped: [],
    deferred: true,
    left: true,
  });
  writeWalmartCart(storage, next);
  return next;
}

export function walmartCartNeedsCheck(record) {
  return Boolean(record && record.status !== "confirmed" && record.lines?.length);
}

export function walmartLineLabel(line) {
  const name = cleanName(line);
  const qty = Math.max(1, Math.floor(Number(line?.quantity) || 1));
  return qty > 1 ? `${name} x${qty}` : name;
}

export function walmartSummaryText(record) {
  if (!record || record.status !== "confirmed") return "";
  const added = record.added?.length || 0;
  const skipped = record.skipped?.length || 0;
  const addedText = added === 1 ? "1 added" : `${added} added`;
  const skippedText = skipped === 1 ? "1 skipped" : `${skipped} skipped`;
  if (!skipped) return `Walmart cart: ${addedText}`;
  if (!added) return `Walmart cart: ${skippedText}`;
  return `Walmart cart: ${addedText}, ${skippedText}`;
}

function namesFor(record, ids) {
  const wanted = new Set(ids || []);
  return (record?.lines || []).filter((line) => wanted.has(line.id)).map(walmartLineLabel);
}

/**
 * Checklist of the lines sent to Walmart. Defaults checked: the cart link
 * adds every sent id, and the shopper unchecks anything that missed.
 * @param {ReturnType<typeof walmartCartRecord> | null} record
 */
export function walmartChecklistHtml(record) {
  const lines = record?.lines || [];
  if (!lines.length) return "";
  const rows = lines
    .map((line) => {
      const label = walmartLineLabel(line);
      return `<label class="shop-row walmart-check-row">
        <input type="checkbox" data-walmart-line="${escapeText(line.id)}" checked />
        <span class="shop-copy"><span class="shop-name">${escapeText(label)}</span><span class="shop-where">Sent to Walmart</span></span>
      </label>`;
    })
    .join("");
  return `<div class="walmart-check-list" id="walmart-return-lines">${rows}</div>`;
}

/** Added / skipped lists after the shopper saves the check. */
export function walmartResultHtml(record) {
  if (!record || record.status !== "confirmed") return "";
  const added = namesFor(record, record.added);
  const skipped = namesFor(record, record.skipped);
  const addedBlock = added.length
    ? `<section class="walmart-result-group"><h3>Added</h3><ul>${added.map((name) => `<li>${escapeText(name)}</li>`).join("")}</ul></section>`
    : `<section class="walmart-result-group"><h3>Added</h3><p class="muted">None of the sent lines were marked added.</p></section>`;
  const skippedBlock = skipped.length
    ? `<section class="walmart-result-group"><h3>Skipped</h3><ul>${skipped.map((name) => `<li>${escapeText(name)}</li>`).join("")}</ul></section>`
    : "";
  const unsent = (record.unsent || []).map((name) => String(name || "").trim()).filter(Boolean);
  const unsentBlock = unsent.length
    ? `<section class="walmart-result-group"><h3>Left off the link</h3><ul>${unsent.map((name) => `<li>${escapeText(name)}</li>`).join("")}</ul></section>`
    : "";
  return `<div class="walmart-result" id="walmart-return-result">${addedBlock}${skippedBlock}${unsentBlock}</div>`;
}

/**
 * Banner on Review and In-store after a check, or while a check is still open.
 * @param {ReturnType<typeof walmartCartRecord> | null} record
 */
export function walmartBannerHtml(record) {
  if (!record?.lines?.length) return "";
  if (record.status === "confirmed") {
    return `<section class="return-banner walmart-cart-banner" id="walmart-return">
      <p>${escapeText(walmartSummaryText(record))}</p>
      ${walmartResultHtml(record)}
    </section>`;
  }
  if (!walmartCartNeedsCheck(record)) return "";
  return `<section class="return-banner walmart-cart-banner" id="walmart-return">
    <p>Check what landed in your Walmart cart.</p>
    <button type="button" class="text-btn" data-walmart-reopen="1">Review sent lines</button>
  </section>`;
}

/**
 * Show the checklist after a real leave, a persisted pending handoff, or a reopen.
 * @param {ReturnType<typeof walmartCartRecord> | null} record
 * @param {{ source?: string, visibility?: string, sheetOpen?: boolean, boot?: boolean }} [event]
 */
export function walmartReturnDecision(record, event = {}) {
  if (!walmartCartNeedsCheck(record)) {
    return { show: false, banner: Boolean(record?.status === "confirmed"), record };
  }
  if (event.sheetOpen) return { show: false, banner: true, record };
  const source = event.source || "";
  if (source === "reopen") return { show: true, banner: false, record };
  if (record.deferred && source !== "reopen") return { show: false, banner: true, record };
  if (source === "boot" && record.status === "pending") return { show: true, banner: false, record };
  if ((source === "visibility" || source === "focus" || source === "pageshow" || source === "browser-finished") && record.left) {
    return { show: true, banner: false, record };
  }
  return { show: false, banner: record.left || record.deferred, record };
}
