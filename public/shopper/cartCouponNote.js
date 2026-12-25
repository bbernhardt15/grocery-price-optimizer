/**
 * A short note above a cart handoff. Grocery Gitter does not clip coupons.
 * The shopper clips them on the store's own page.
 */

import { couponPageFor } from "./coupons.js";
import { bannerFromChain, KROGER_CART_HOSTS } from "./krogerBanners.js";

export const KROGER_CLIP_NOTE = "Clip your Kroger coupons first so they apply to your cart";
export const WALMART_CLIP_NOTE = "Clip your Walmart coupons first so they apply to your cart";
export const CLIP_HONESTY = "Coupons are clipped on the store's site, not by Grocery Gitter.";

const WALMART_HOSTS = new Set(["walmart.com", "www.walmart.com"]);
const KROGER_COUPON_PATH = "/savings/cl/coupons/";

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

/** Known Kroger-family banner, or null when the name is some other store. */
export function matchedKrogerFamily(name) {
  const raw = clean(name);
  if (!raw) return null;
  const banner = bannerFromChain(raw);
  if (/^kroger$/i.test(raw)) return banner;
  if (banner.id !== "kroger") return banner;
  return null;
}

function familyBanner(storeName, bannerName) {
  return matchedKrogerFamily(bannerName) || matchedKrogerFamily(storeName) || bannerFromChain("Kroger");
}

function couponPathAllowed(hostname, pathname) {
  const path = String(pathname || "");
  if (KROGER_CART_HOSTS.has(hostname)) {
    return path === "/savings/cl/coupons" || path === "/savings/cl/coupons/" || path.startsWith("/savings/cl/coupons/");
  }
  if (WALMART_HOSTS.has(hostname)) {
    return path === "/walmartcash" || path === "/walmartcash/" || path.startsWith("/walmartcash/");
  }
  return false;
}

/** Allow only https coupon pages on known Kroger-family hosts or Walmart. */
export function allowedCouponHref(url) {
  try {
    const parsed = new URL(String(url || ""));
    if (parsed.protocol !== "https:") return "";
    if (parsed.username || parsed.password) return "";
    if (parsed.port && parsed.port !== "443") return "";
    const host = String(parsed.hostname || "");
    if (!host || host.endsWith(".")) return "";
    if (!couponPathAllowed(host, parsed.pathname)) return "";
    return parsed.href;
  } catch {
    /* reject malformed or non-URL values such as javascript:alert(1) */
  }
  return "";
}

export function krogerFamilyCouponPage(bannerName) {
  const banner = familyBanner("Kroger", bannerName);
  const host = KROGER_CART_HOSTS.has(banner.cartHost) ? banner.cartHost : "www.kroger.com";
  const name = banner.name || "Kroger";
  return {
    storeName: name,
    url: `https://${host}${KROGER_COUPON_PATH}`,
    label: `${name} digital coupons`,
    kind: "coupons",
  };
}

export function clipNoteForBanner(bannerName) {
  const name = clean(bannerName) || "Kroger";
  return `Clip your ${name} coupons first so they apply to your cart`;
}

/**
 * @param {string} storeName
 * @param {{ url?: string, label?: string } | null | undefined} [page]
 * @param {string} [bannerName]
 */
export function cartCouponCallout(storeName, page, bannerName) {
  const name = clean(storeName);
  const key = name.toLowerCase();
  const kroger = Boolean(matchedKrogerFamily(name) || (key.includes("kroger") && matchedKrogerFamily(bannerName || "Kroger")));
  const walmart = key.includes("walmart");
  if (!kroger && !walmart) return "";
  const display = kroger ? clean(bannerName) || familyBanner(name, bannerName).name || "Kroger" : "Walmart";
  const lead = kroger ? clipNoteForBanner(display) : WALMART_CLIP_NOTE;
  const familyPage = kroger ? krogerFamilyCouponPage(display) : null;
  const known = kroger ? familyPage : page && page.url ? page : couponPageFor(name);
  const url = allowedCouponHref(clean(known?.url) || familyPage?.url || "");
  const label = kroger ? `${display} digital coupons` : clean(known?.label) || "Walmart Cash";
  const link = url
    ? `<a class="cart-coupon-link" href="${escapeText(url)}" data-coupon-link="${escapeText(url)}" data-store-leave="${escapeText(name)}" data-leave-kind="coupons">${escapeText(label)}</a>`
    : "";
  return `<aside class="cart-coupon-callout" data-coupon-callout="${escapeText(name)}">
    <p class="cart-coupon-lead">${escapeText(lead)}</p>
    <p class="cart-coupon-honest">${escapeText(CLIP_HONESTY)}</p>
    ${link}
  </aside>`;
}
