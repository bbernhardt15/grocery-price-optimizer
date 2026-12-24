/**
 * Production autocomplete for GET /api/search-catalog.
 * FatSecret hits stay when they are Generic, a national brand, or a
 * Kroger-family / Walmart store brand. Demo ids and other-retailer store
 * brands stay out of that live response.
 */

const KEEP_STORE_BRANDS = new Set(
  [
    "kroger",
    "simple truth",
    "private selection",
    "great value",
    "marketside",
    "equate",
    "parent's choice",
    "sam's choice",
    "sams choice",
    "bettergoods",
  ].map((brand) => brand.toLowerCase())
);

const OTHER_RETAIL_BRANDS = new Set(
  [
    "good & gather",
    "good and gather",
    "market pantry",
    "up & up",
    "up and up",
    "favorite day",
    "target",
    "friendly farms",
    "kirkwood",
    "l'oven fresh",
    "loven fresh",
    "goldhen",
    "earthly grains",
    "reggano",
    "countryside creamery",
    "millville",
    "clancy's",
    "clancys",
    "specially selected",
    "aldi",
    "never any",
    "fit & active",
    "our family",
    "publix",
    "publix greenwise",
    "greenwise",
    "member's mark",
    "members mark",
    "kirkland",
    "kirkland signature",
    "365",
    "365 by whole foods market",
    "trader joe's",
    "trader joes",
    "hy-vee",
    "hyvee",
    "meijer",
    "h-e-b",
    "heb",
    "food lion",
    "giant eagle",
    "stop & shop",
    "wegmans",
    "safeway",
    "signature select",
    "o organics",
    "lucerne",
    "food club",
    "essential everyday",
  ].map((brand) => brand.toLowerCase())
);

export type AutocompleteHit = {
  id: string;
  name: string;
  brand: string;
};

function brandKey(brand: string): string {
  return brand.trim().toLowerCase().replace(/['’]/g, "'");
}

/** Demo catalog rows use `demo-…` or grouped `upc:…` ids, not FatSecret food ids. */
export function isDemoAutocompleteId(id: string): boolean {
  const value = String(id || "")
    .trim()
    .toLowerCase();
  return value.startsWith("demo-") || value.startsWith("upc:");
}

export function keepAutocompleteBrand(brand: string): boolean {
  const key = brandKey(brand);
  if (!key || key === "generic") return true;
  if (KEEP_STORE_BRANDS.has(key)) return true;
  if (OTHER_RETAIL_BRANDS.has(key)) return false;
  return true;
}

/** Live FatSecret autocomplete: drop demo ids and other-retailer store brands. */
export function filterProductionAutocomplete<T extends AutocompleteHit>(rows: T[]): T[] {
  return rows.filter((row) => !isDemoAutocompleteId(row.id) && keepAutocompleteBrand(row.brand));
}
