/**
 * Shopper barcode entry. Camera scan uses BarcodeDetector when the browser
 * has it. Manual typing always works, including iOS Safari.
 */

import { catalogZip, withServiceZip } from "./serviceArea.js";

export function barcodeDigits(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 14);
}

export function barcodeDetectorAvailable(root = globalThis) {
  return typeof root?.BarcodeDetector === "function";
}

export function barcodeLookupPath(upc, zip) {
  const digits = barcodeDigits(upc);
  if (digits.length < 8) return "";
  return withServiceZip(`/api/catalog/barcode?upc=${encodeURIComponent(digits)}`, zip);
}

export function barcodeHomeHtml() {
  const camera = barcodeDetectorAvailable()
    ? `<button type="button" class="ghost" id="import-barcode-scan">Scan with camera</button>`
    : `<p class="muted" id="import-barcode-fallback">This browser can't scan a barcode. Type or paste the UPC.</p>`;
  return `<section class="import-barcode" id="import-barcode">
    <p class="profile-label">Add by barcode</p>
    <label class="sr-only" for="import-barcode-upc">UPC</label>
    <div class="import-barcode-row">
      <input id="import-barcode-upc" type="text" inputmode="numeric" autocomplete="off" maxlength="18" placeholder="UPC or barcode" />
      <button type="button" class="primary" id="import-barcode-go">Look up</button>
    </div>
    ${camera}
    <p id="import-barcode-status" class="import-status" role="status"></p>
    <div id="import-barcode-results"></div>
    <video id="import-barcode-video" class="import-barcode-video" playsinline muted hidden></video>
  </section>`;
}

export function barcodeResultsHtml(products, escapeHtml) {
  const rows = Array.isArray(products) ? products : [];
  if (!rows.length) return `<p class="muted">No Kroger or Walmart match for that barcode.</p>`;
  return `<ul class="import-barcode-hits">${rows
    .slice(0, 6)
    .map((product) => {
      const name = escapeHtml(product.familyName || product.name || "Item");
      const brand = product.brand ? ` · ${escapeHtml(product.brand)}` : "";
      return `<li><button type="button" class="ghost" data-barcode-add="${escapeHtml(product.id)}">${name}${brand}</button></li>`;
    })
    .join("")}</ul>`;
}

export async function lookupBarcode({ upc, zip, apiUrl, fetchImpl = fetch }) {
  const path = barcodeLookupPath(upc, zip);
  if (!path) return { ok: false, error: "Enter a ZIP in your area, then the barcode." };
  const response = await fetchImpl(apiUrl(path));
  const body = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, status: response.status, error: body.error || "Barcode lookup failed.", code: body.code };
  return { ok: true, upc: body.upc, products: body.products || [] };
}

export function savedCatalogZip(storage = globalThis.localStorage) {
  try {
    return catalogZip(storage?.getItem?.("gg-zip") || "");
  } catch {
    return "";
  }
}
