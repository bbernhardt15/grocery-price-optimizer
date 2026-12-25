/**
 * A store card shows the checkout on the collapsed row. Opening it
 * only lists the items.
 */

function clean(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function escapeText(value) {
  return clean(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function itemCount(store) {
  const items = Array.isArray(store?.items) ? store.items : [];
  const units = items.reduce((sum, item) => sum + (Number(item?.quantity) > 0 ? Number(item.quantity) : 1), 0);
  return units || items.length || 0;
}

/** Review-tab label. Walmart is a cart link, not a sign-in. */
export function reviewCheckoutLabel(store) {
  const type = store?.handoff?.action?.type || "";
  const name = clean(store?.displayName || store?.storeName) || "the store";
  const count = itemCount(store);
  const noun = count === 1 ? "item" : "items";
  if (type === "kroger_cart") return count ? `Send ${count} ${noun} to ${name} Cart` : `Send to ${name} Cart`;
  if (type === "walmart_cart") return count ? `Open ${count} ${noun} in Walmart Cart` : "Open Walmart Cart";
  const label = clean(store?.handoff?.action?.label);
  if (label) return label.replace(/^Open in Walmart cart$/i, "Open Walmart Cart").replace(/\bKroger\b/g, name);
  return `Open ${name} list`;
}

/**
 * Swap the button's visible words without moving the control.
 * @param {string} actionHtml
 * @param {string} label
 */
export function withCheckoutLabel(actionHtml, label) {
  const html = String(actionHtml || "");
  const next = escapeText(label);
  if (!html || !next) return html;
  return html.replace(/>([^<]*)<\/button>/, `>${next}</button>`);
}

/**
 * @param {{ name: string, countLabel: string, total?: string, markHtml?: string, actionHtml: string, itemsHtml: string, couponsHtml?: string, swapsHtml?: string, extraHtml?: string }} card
 */
export function reviewStoreCardHtml(card) {
  const total = card.total
    ? `<strong>${escapeText(card.total)}</strong><span class="before-tax">before tax</span>`
    : "";
  const minHeight = Math.max(0, Math.floor(Number(card.minHeight) || 0));
  const style = minHeight ? ` style="min-height:${minHeight}px"` : "";
  const storeKey = card.storeKey || card.name;
  const distance = card.distance ? `<span class="store-distance">${escapeText(card.distance)}</span>` : "";
  return `<article class="calm-store review-store" data-store="${escapeText(storeKey)}"${style}>
    <header class="review-store-head">
      <h3 class="store-fold-name">${escapeText(card.name)}</h3>
      <button type="button" class="ghost" data-cart-popup="${escapeText(storeKey)}">Open cart</button>
      ${card.retryHtml || ""}
      <p class="review-store-meta"><span>${escapeText(card.countLabel)}</span>${distance}${total}</p>
    </header>
    ${card.extraHtml || ""}
    <div class="review-store-main">
      <details class="store-fold">
        <summary>Items in this cart</summary>
        ${card.markHtml || ""}
        <p class="price-source">Shelf estimates from ${escapeText(card.name)}. Not a checkout total.</p>
        <ul class="review-lines">${card.itemsHtml || ""}</ul>
        ${card.swapsHtml || ""}
      </details>
      <div class="shop-actions review-checkout">${card.actionHtml || ""}</div>
    </div>
    ${card.couponsHtml || ""}
  </article>`;
}
