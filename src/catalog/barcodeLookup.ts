/**
 * Catalog lookup by UPC. Digits are normalized with the same GTIN helpers
 * the rest of the catalog uses. Results stay on Kroger-family and Walmart.
 */

import { demoBrowseProducts } from "./demoCatalog";
import { catalogJoinKey, expandUpcE, upcKey } from "./normalize";
import { restrictReleaseProduct } from "./releaseStores";
import { loadKnownProducts } from "./service";
import type { BrowseProduct } from "./types";

export type BarcodeLookup = {
  upc: string;
  key: string;
  products: BrowseProduct[];
};

function digitsOf(value: unknown): string {
  if (Array.isArray(value)) return digitsOf(value[0]);
  return String(value ?? "").replace(/\D/g, "");
}

/** Expand UPC-E, keep UPC-A / EAN-13 / GTIN-14 digits, and drop punctuation. */
export function normalizeBarcodeUpc(value: unknown): string {
  const digits = digitsOf(value);
  if (!digits) return "";
  const expanded = expandUpcE(digits);
  if (expanded) return expanded;
  if (digits.length === 11 && digits[0] !== "0") return `0${digits}`;
  return digits;
}

function joinKeysFor(upc: string): string[] {
  const keys = new Set<string>();
  const add = (value: string | null | undefined) => {
    const key = String(value || "").replace(/^0+/, "");
    if (key) keys.add(key);
  };
  add(upcKey(upc));
  add(upcKey(upc, { source: "kroger-product-id" }));
  const stripped = upc.replace(/^0+/, "");
  if (stripped.length >= 8) add(stripped);
  return [...keys];
}

function productKeys(product: BrowseProduct): string[] {
  const keys = new Set<string>();
  const add = (value: string | null | undefined) => {
    const key = String(value || "").replace(/^0+/, "");
    if (key) keys.add(key);
  };
  add(catalogJoinKey({ storeName: product.bestOffer?.storeName, upc: product.upc, productId: product.bestOffer?.productId }));
  add(upcKey(product.upc));
  add((product.upc || "").replace(/\D/g, ""));
  if (product.id.startsWith("upc:")) add(product.id.slice(4));
  for (const offer of product.offers || []) {
    add(upcKey(offer.upc));
    add((offer.upc || "").replace(/\D/g, ""));
    add(offer.productId);
  }
  return [...keys];
}

export function productMatchesBarcode(product: BrowseProduct, upc: string): boolean {
  const wanted = new Set(joinKeysFor(upc));
  if (!wanted.size) return false;
  return productKeys(product).some((key) => wanted.has(key));
}

function uniqueNeedles(upc: string): string[] {
  const needles = new Set<string>();
  const add = (value: string | null | undefined) => {
    const digits = String(value || "").replace(/\D/g, "");
    if (digits.length >= 8) needles.add(digits);
  };
  add(upc);
  add(upc.padStart(12, "0"));
  add(upc.padStart(13, "0"));
  add(upc.padStart(14, "0"));
  const key = upcKey(upc);
  if (key) {
    add(key);
    add(key.padStart(12, "0"));
    add(key.padStart(13, "0"));
  }
  return [...needles];
}

export async function lookupCatalogBarcode(rawUpc: unknown): Promise<BarcodeLookup | { error: string }> {
  const upc = normalizeBarcodeUpc(rawUpc);
  if (upc.length < 8 || upc.length > 14) {
    return { error: "upc must be 8 to 14 digits." };
  }
  const keys = joinKeysFor(upc);
  if (!keys.length) {
    return { error: "upc must be 8 to 14 digits." };
  }
  const loaded = await loadKnownProducts({ upcs: uniqueNeedles(upc) });
  const pool = loaded.length ? loaded : demoBrowseProducts();
  const products = pool
    .filter((product) => productMatchesBarcode(product, upc))
    .flatMap((product) => {
      const kept = restrictReleaseProduct(product);
      return kept ? [kept] : [];
    });
  return { upc, key: keys[0], products };
}
