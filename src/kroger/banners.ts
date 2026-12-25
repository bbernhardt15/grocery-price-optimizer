/**
 * Kroger-family grocery banners. Locations API `chain` values map to a
 * shopper-facing name, OAuth `banner` query, and cart host.
 * Fuel, convenience, express, and pharmacy-only stops are not grocery stores.
 * Copps and Owen's no longer have their own shopping sites, so cart links
 * use the live successor hosts (Pick 'n Save and Kroger).
 */

export type KrogerBannerId =
  | "kroger"
  | "ralphs"
  | "harristeeter"
  | "kingsoopers"
  | "frys"
  | "fredmeyer"
  | "smiths"
  | "marianos"
  | "picknsave"
  | "metromarket"
  | "dillons"
  | "qfc"
  | "food4less"
  | "foodsco"
  | "citymarket"
  | "bakers"
  | "gerbes"
  | "jayc"
  | "payless"
  | "rulerfoods"
  | "copps"
  | "owens";

export type KrogerBanner = {
  id: KrogerBannerId;
  name: string;
  oauth: string;
  cartHost: string;
  cartUrl: string;
};

const BANNERS: Record<KrogerBannerId, KrogerBanner> = {
  kroger: banner("kroger", "Kroger", "kroger", "www.kroger.com"),
  ralphs: banner("ralphs", "Ralphs", "ralphs", "www.ralphs.com"),
  harristeeter: banner("harristeeter", "Harris Teeter", "harristeeter", "www.harristeeter.com"),
  kingsoopers: banner("kingsoopers", "King Soopers", "kingsoopers", "www.kingsoopers.com"),
  frys: banner("frys", "Fry's", "frys", "www.frysfood.com"),
  fredmeyer: banner("fredmeyer", "Fred Meyer", "fredmeyer", "www.fredmeyer.com"),
  smiths: banner("smiths", "Smith's", "smiths", "www.smithsfoodanddrug.com"),
  marianos: banner("marianos", "Mariano's", "marianos", "www.marianos.com"),
  picknsave: banner("picknsave", "Pick 'n Save", "picknsave", "www.picknsave.com"),
  metromarket: banner("metromarket", "Metro Market", "metromarket", "www.metromarket.net"),
  dillons: banner("dillons", "Dillons", "dillons", "www.dillons.com"),
  qfc: banner("qfc", "QFC", "qfc", "www.qfc.com"),
  food4less: banner("food4less", "Food 4 Less", "food4less", "www.food4less.com"),
  foodsco: banner("foodsco", "Foods Co", "foodsco", "www.foodsco.net"),
  citymarket: banner("citymarket", "City Market", "citymarket", "www.citymarket.com"),
  bakers: banner("bakers", "Baker's", "bakers", "www.bakersplus.com"),
  gerbes: banner("gerbes", "Gerbes", "gerbes", "www.gerbes.com"),
  jayc: banner("jayc", "Jay C", "jaycfoods", "www.jaycfoods.com"),
  payless: banner("payless", "Pay Less", "payless", "www.pay-less.com"),
  rulerfoods: banner("rulerfoods", "Ruler Foods", "rulerfoods", "www.rulerfoods.com"),
  copps: banner("copps", "Copps", "picknsave", "www.picknsave.com"),
  owens: banner("owens", "Owen's", "kroger", "www.kroger.com"),
};

function banner(id: KrogerBannerId, name: string, oauth: string, cartHost: string): KrogerBanner {
  return { id, name, oauth, cartHost, cartUrl: `https://${cartHost}/cart` };
}

const CHAIN_ALIASES: Array<[RegExp, KrogerBannerId]> = [
  [/^harris\s*teeter$|^hart$/i, "harristeeter"],
  [/^king\s*soopers$/i, "kingsoopers"],
  [/^fry'?s(?:\s+food(?:\s+stores)?)?$|^frys$/i, "frys"],
  [/^fred\s*meyer$|^fred$/i, "fredmeyer"],
  [/^smith'?s(?:\s+food(?:\s+and|&)\s+drug)?$|^smiths$/i, "smiths"],
  [/^mariano'?s$|^marianos$/i, "marianos"],
  [/^pick\s*'?n\s*save$|^picknsave$/i, "picknsave"],
  [/^metro\s*market$/i, "metromarket"],
  [/^dillon'?s$|^dillons$/i, "dillons"],
  [/^qfc$|^quality\s+food\s+centers?$/i, "qfc"],
  [/^food\s*4\s*less$|^food4less$/i, "food4less"],
  [/^foods\s*co$|^foodsco$/i, "foodsco"],
  [/^city\s*market$/i, "citymarket"],
  [/^baker'?s$|^bakers$/i, "bakers"],
  [/^gerbes$/i, "gerbes"],
  [/^jay\s*c(?:\s+foods)?$|^jayc(?:foods)?$/i, "jayc"],
  [/^pay\s*-?\s*less(?:\s+super\s+markets?)?$|^payless$/i, "payless"],
  [/^ruler(?:\s+foods)?$/i, "rulerfoods"],
  [/^copps(?:\s+food(?:\s+center)?)?$/i, "copps"],
  [/^owen'?s(?:\s+market)?$|^owens$/i, "owens"],
  [/^ralphs$/i, "ralphs"],
  [/^kroger$/i, "kroger"],
];

const NON_GROCERY =
  /\b(?:shell(?:\s+company)?|turkey\s*hill|loaf\s*'?n\s*jug|kwik\s*shop|quik\s*stop|smith'?s?\s+express|fuel(?:\s+center)?|gas(?:\s+station)?|convenience|c-?store|kroger\s+fuel|turbo\s+tanks?)\b/i;

const GROCERY_DEPT = /\b(?:grocery|produce|deli|bakery|dairy|meat|seafood|floral)\b/i;

export const FALLBACK_BANNER = BANNERS.kroger;

export const KROGER_CART_HOSTS = new Set(Object.values(BANNERS).map((row) => row.cartHost));

export function allKrogerBanners(): KrogerBanner[] {
  return Object.values(BANNERS);
}

export function bannerById(id: string | null | undefined): KrogerBanner {
  const key = String(id || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (key === "jaycfoods" || key === "jayc") return BANNERS.jayc;
  if (key === "harristeeter" || key === "hart") return BANNERS.harristeeter;
  if (key === "owens" || key === "owen") return BANNERS.owens;
  return BANNERS[key as KrogerBannerId] || FALLBACK_BANNER;
}

export function isVerifiedGroceryBannerChain(chain: unknown, name?: unknown): boolean {
  if (isNonGroceryKrogerChain(chain, name)) return false;
  const raw = String(chain || name || "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!raw) return false;
  for (const [pattern] of CHAIN_ALIASES) {
    if (pattern.test(raw)) return true;
  }
  const folded = raw.toLowerCase();
  return Object.values(BANNERS).some((row) => {
    const name = row.name.toLowerCase();
    return folded === name || folded === row.id || folded === row.oauth || folded.startsWith(`${name} `) || folded.startsWith(`${row.id} `);
  });
}

export function bannerFromChain(chain: unknown, name?: unknown): KrogerBanner {
  const raw = String(chain || name || "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!raw) return FALLBACK_BANNER;
  for (const [pattern, id] of CHAIN_ALIASES) {
    if (pattern.test(raw)) return BANNERS[id];
  }
  const folded = raw.toLowerCase();
  for (const row of Object.values(BANNERS)) {
    if (folded === row.name.toLowerCase() || folded === row.id || folded === row.oauth) return row;
  }
  return FALLBACK_BANNER;
}

export function isNonGroceryKrogerChain(chain: unknown, name?: unknown): boolean {
  const text = `${chain || ""} ${name || ""}`.replace(/\s+/g, " ").trim();
  if (!text) return false;
  if (NON_GROCERY.test(text)) return true;
  const folded = String(chain || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
  return (
    folded === "SHELL COMPANY" ||
    folded === "SHELL" ||
    folded === "KROGER FUEL" ||
    folded === "TURKEY HILL" ||
    folded === "LOAF N JUG" ||
    folded === "KWIK SHOP" ||
    folded === "QUIK STOP" ||
    folded === "SMITHS EXPRESS"
  );
}

export function isGroceryKrogerLocation(row: {
  locationId?: unknown;
  chain?: unknown;
  name?: unknown;
  departments?: Array<{ id?: unknown; name?: unknown }> | null;
}): boolean {
  if (isNonGroceryKrogerChain(row?.chain, row?.name)) return false;
  const departments = Array.isArray(row?.departments) ? row.departments : [];
  if (!departments.length) return isVerifiedGroceryBannerChain(row?.chain, row?.name);
  const labels = departments.map((dept) => `${dept?.id || ""} ${dept?.name || ""}`).join(" ");
  if (!GROCERY_DEPT.test(labels)) return false;
  return true;
}

export function pickGroceryLocation<T extends { locationId?: string; chain?: unknown; name?: unknown; departments?: Array<{ id?: unknown; name?: unknown }> | null }>(
  rows: T[] | null | undefined
): T | null {
  for (const row of rows || []) {
    const id = String(row?.locationId || "").trim();
    if (!id) continue;
    if (!isGroceryKrogerLocation(row)) continue;
    return row;
  }
  return null;
}

export function groceryLocations<T extends { locationId?: string; chain?: unknown; name?: unknown; departments?: Array<{ id?: unknown; name?: unknown }> | null }>(
  rows: T[] | null | undefined
): T[] {
  return (rows || []).filter((row) => String(row?.locationId || "").trim() && isGroceryKrogerLocation(row));
}

/** ZIP3 fallback when Locations credentials are missing (demo / e2e). */
export function bannerIdForZip(zip: unknown): KrogerBannerId {
  const digits = String(zip || "").replace(/\D/g, "").slice(0, 5);
  if (digits.length < 3) return "kroger";
  const zip3 = Number(digits.slice(0, 3));
  if (zip3 >= 900 && zip3 <= 935) return "ralphs";
  if (zip3 >= 936 && zip3 <= 961) return "foodsco";
  if (zip3 >= 980 && zip3 <= 994) return zip3 >= 980 && zip3 <= 985 ? "qfc" : "fredmeyer";
  if (zip3 >= 970 && zip3 <= 979) return "fredmeyer";
  if (zip3 >= 800 && zip3 <= 816) return zip3 >= 812 && zip3 <= 816 ? "citymarket" : "kingsoopers";
  if (zip3 >= 850 && zip3 <= 865) return "frys";
  if (zip3 >= 840 && zip3 <= 847) return "smiths";
  if (zip3 >= 832 && zip3 <= 838) return "smiths";
  if (zip3 >= 270 && zip3 <= 289) return "harristeeter";
  if (zip3 >= 280 && zip3 <= 289) return "harristeeter";
  if (zip3 >= 290 && zip3 <= 299) return "harristeeter";
  if (zip3 >= 220 && zip3 <= 246) return "harristeeter";
  if (zip3 >= 200 && zip3 <= 219) return "harristeeter";
  if (zip3 >= 600 && zip3 <= 608) return "marianos";
  if (zip3 >= 530 && zip3 <= 532) return "metromarket";
  if (zip3 >= 530 && zip3 <= 549) return "picknsave";
  if (zip3 >= 660 && zip3 <= 679) return "dillons";
  if (zip3 >= 670 && zip3 <= 672) return "dillons";
  if (zip3 >= 680 && zip3 <= 681) return "bakers";
  if (zip3 >= 650 && zip3 <= 658) return "gerbes";
  if (zip3 >= 471 && zip3 <= 475) return "jayc";
  if (zip3 >= 460 && zip3 <= 469) return "kroger";
  if (zip3 >= 400 && zip3 <= 427) return "kroger";
  return "kroger";
}

export function bannerForZip(zip: unknown): KrogerBanner {
  return bannerById(bannerIdForZip(zip));
}

export function cartUrlForBanner(idOrChain: unknown): string {
  return bannerFromChain(idOrChain).cartUrl;
}

export function oauthBannerParam(idOrChain: unknown): string {
  return bannerFromChain(idOrChain).oauth;
}

export function allowedKrogerCartUrl(url: unknown): string {
  try {
    const parsed = new URL(String(url || ""));
    if (parsed.protocol === "https:" && KROGER_CART_HOSTS.has(parsed.hostname) && parsed.pathname === "/cart") {
      return `https://${parsed.hostname}/cart`;
    }
  } catch {
    /* fall through */
  }
  return FALLBACK_BANNER.cartUrl;
}

export function displayKrogerBannerName(storeName: unknown, bannerName?: unknown): string {
  const store = String(storeName || "").trim();
  if (!store) return String(bannerName || FALLBACK_BANNER.name);
  if (/^kroger$/i.test(store) && bannerName) return String(bannerName);
  return store;
}
