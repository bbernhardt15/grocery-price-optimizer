/**
 * Phase 2 Shop helpers: tile prices, savings, and quantity chrome.
 */

export function moneyLabel(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "";
  return `$${amount.toFixed(2)}`;
}

export function unitPriceLabel(product) {
  const text = String(product?.valueText || product?.unitPriceText || "").trim();
  if (text) return text;
  const unit = Number(product?.unitPrice);
  const basis = String(product?.valueBasis || product?.unit || "").trim();
  if (!Number.isFinite(unit) || unit <= 0) return "";
  if (unit < 0.1 && /oz/i.test(basis || "oz")) return `${(unit * 100).toFixed(1)}¢/${basis || "oz"}`;
  return `${moneyLabel(unit)}${basis ? `/${basis}` : ""}`;
}

export function offerPrice(product, storeTest) {
  const offers = Array.isArray(product?.offers) ? product.offers : [];
  const hit = offers.find((offer) => storeTest(String(offer?.storeName || "")));
  const price = Number(hit?.price);
  return Number.isFinite(price) ? price : null;
}

export function savingsSpread(product) {
  const kroger = offerPrice(product, (name) => !/walmart/i.test(name));
  const walmart = offerPrice(product, (name) => /walmart/i.test(name));
  if (kroger == null || walmart == null) return null;
  const save = Math.abs(kroger - walmart);
  if (save < 0.05) return null;
  return {
    save,
    cheaper: kroger <= walmart ? "kroger" : "walmart",
    kroger,
    walmart,
  };
}

export function savingsBadgeHtml(product) {
  const spread = savingsSpread(product);
  if (!spread) return "";
  return `<span class="save-badge">Save ${moneyLabel(spread.save)}</span>`;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function shopQtyHtml({ id, title, quantity, added }) {
  const safeTitle = escapeHtml(title || "item");
  const safeId = escapeHtml(id || "");
  if (!added) {
    return `<button type="button" class="shop-plus" data-quick-add="${safeId}" data-inc="${safeId}" aria-label="Add ${safeTitle}">+</button>`;
  }
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  return `<div class="shop-stepper" data-added="1">
    <button type="button" data-dec="${safeId}" aria-label="Decrease quantity of ${safeTitle}">−</button>
    <output>${qty}</output>
    <button type="button" data-inc="${safeId}" aria-label="Increase quantity of ${safeTitle}">+</button>
  </div>`;
}

export function locationPillLabel(zip, storeNames) {
  const code = String(zip || "").replace(/\D/g, "").slice(0, 5);
  if (!/^\d{5}$/.test(code)) return "Add ZIP ▾";
  const names = (Array.isArray(storeNames) ? storeNames : [])
    .map((name) => String(name || "").trim())
    .filter(Boolean);
  const unique = [...new Set(names)];
  if (!unique.length) return `${code} · stores ▾`;
  return `${code} · ${unique.join(" + ")} ▾`;
}
