/**
 * Shopping list rows. A missing photo uses a compact initial badge, never an empty square.
 */

import { productPhotoHtml } from "./productPhoto.js";

export { PUSH_ALERT_COPY as LIST_ALERT_BENEFIT } from "./alertDelivery.js";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** @param {string | null | undefined} url */
export function listThumbHtml(url, title) {
  const src = String(url || "").trim();
  if (src) return productPhotoHtml(src);
  const initial = String(title || "?").trim().charAt(0).toUpperCase() || "?";
  return `<span class="product-placeholder list-thumb-badge" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

/** @param {boolean} on */
export function listAlertStateLabel(on) {
  return on ? "On" : "Off";
}
