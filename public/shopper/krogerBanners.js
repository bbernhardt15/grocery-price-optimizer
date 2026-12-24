/**
 * Shopper-facing Kroger-family banner names, OAuth banner ids, and cart hosts.
 * Keep in sync with src/kroger/banners.ts.
 * Copps carts use Pick 'n Save; Owen's carts use Kroger.
 */

export const KROGER_BANNER_KEY = "gg-kroger-banner";

const BANNERS = {
  kroger: { id: "kroger", name: "Kroger", oauth: "kroger", cartHost: "www.kroger.com" },
  ralphs: { id: "ralphs", name: "Ralphs", oauth: "ralphs", cartHost: "www.ralphs.com" },
  harristeeter: { id: "harristeeter", name: "Harris Teeter", oauth: "harristeeter", cartHost: "www.harristeeter.com" },
  kingsoopers: { id: "kingsoopers", name: "King Soopers", oauth: "kingsoopers", cartHost: "www.kingsoopers.com" },
  frys: { id: "frys", name: "Fry's", oauth: "frys", cartHost: "www.frysfood.com" },
  fredmeyer: { id: "fredmeyer", name: "Fred Meyer", oauth: "fredmeyer", cartHost: "www.fredmeyer.com" },
  smiths: { id: "smiths", name: "Smith's", oauth: "smiths", cartHost: "www.smithsfoodanddrug.com" },
  marianos: { id: "marianos", name: "Mariano's", oauth: "marianos", cartHost: "www.marianos.com" },
  picknsave: { id: "picknsave", name: "Pick 'n Save", oauth: "picknsave", cartHost: "www.picknsave.com" },
  metromarket: { id: "metromarket", name: "Metro Market", oauth: "metromarket", cartHost: "www.metromarket.net" },
  dillons: { id: "dillons", name: "Dillons", oauth: "dillons", cartHost: "www.dillons.com" },
  qfc: { id: "qfc", name: "QFC", oauth: "qfc", cartHost: "www.qfc.com" },
  food4less: { id: "food4less", name: "Food 4 Less", oauth: "food4less", cartHost: "www.food4less.com" },
  foodsco: { id: "foodsco", name: "Foods Co", oauth: "foodsco", cartHost: "www.foodsco.net" },
  citymarket: { id: "citymarket", name: "City Market", oauth: "citymarket", cartHost: "www.citymarket.com" },
  bakers: { id: "bakers", name: "Baker's", oauth: "bakers", cartHost: "www.bakersplus.com" },
  gerbes: { id: "gerbes", name: "Gerbes", oauth: "gerbes", cartHost: "www.gerbes.com" },
  jayc: { id: "jayc", name: "Jay C", oauth: "jaycfoods", cartHost: "www.jaycfoods.com" },
  payless: { id: "payless", name: "Pay Less", oauth: "payless", cartHost: "www.pay-less.com" },
  rulerfoods: { id: "rulerfoods", name: "Ruler Foods", oauth: "rulerfoods", cartHost: "www.rulerfoods.com" },
  copps: { id: "copps", name: "Copps", oauth: "picknsave", cartHost: "www.picknsave.com" },
  owens: { id: "owens", name: "Owen's", oauth: "kroger", cartHost: "www.kroger.com" },
};

const ALIASES = [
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
  /\b(?:shell(?:\s+company)?|turkey\s*hill|loaf\s*'?n\s*jug|kwik\s*shop|quik\s*stop|smith'?s?\s+express|fuel(?:\s+center)?|gas(?:\s+station)?|convenience|c-?store|kroger\s+fuel|turbo\s+tanks?|express)\b/i;

export const FALLBACK_BANNER = withCart(BANNERS.kroger);
export const KROGER_CART_HOSTS = new Set(Object.values(BANNERS).map((row) => row.cartHost));

function withCart(row) {
  return { ...row, cartUrl: `https://${row.cartHost}/cart` };
}

export function bannerById(id) {
  const key = String(id || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (key === "jaycfoods") return withCart(BANNERS.jayc);
  if (key === "hart") return withCart(BANNERS.harristeeter);
  if (key === "owens" || key === "owen") return withCart(BANNERS.owens);
  return withCart(BANNERS[key] || BANNERS.kroger);
}

export function bannerFromChain(chain, name) {
  const raw = String(chain || name || "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!raw) return FALLBACK_BANNER;
  for (const [pattern, id] of ALIASES) {
    if (pattern.test(raw)) return withCart(BANNERS[id]);
  }
  const folded = raw.toLowerCase();
  for (const row of Object.values(BANNERS)) {
    if (folded === row.name.toLowerCase() || folded === row.id || folded === row.oauth) return withCart(row);
  }
  return FALLBACK_BANNER;
}

export function isNonGroceryKrogerChain(chain, name) {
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

export function bannerIdForZip(zip) {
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
  if (zip3 >= 270 && zip3 <= 299) return "harristeeter";
  if (zip3 >= 200 && zip3 <= 246) return "harristeeter";
  if (zip3 >= 600 && zip3 <= 608) return "marianos";
  if (zip3 >= 530 && zip3 <= 532) return "metromarket";
  if (zip3 >= 530 && zip3 <= 549) return "picknsave";
  if (zip3 >= 660 && zip3 <= 679) return "dillons";
  if (zip3 >= 680 && zip3 <= 681) return "bakers";
  if (zip3 >= 650 && zip3 <= 658) return "gerbes";
  if (zip3 >= 471 && zip3 <= 475) return "jayc";
  return "kroger";
}

export function bannerForZip(zip) {
  return bannerById(bannerIdForZip(zip));
}

export function cartUrlForBanner(idOrChain) {
  return bannerFromChain(idOrChain).cartUrl;
}

export function allowedKrogerCartUrl(url) {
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

export function locationBanner(zip, saved) {
  return saved?.name ? saved : bannerForZip(zip);
}

export function displayKrogerBannerName(storeName, bannerName) {
  const store = String(storeName || "").trim();
  if (!store) return String(bannerName || FALLBACK_BANNER.name);
  if (/^kroger$/i.test(store) && bannerName) return String(bannerName);
  return store;
}

export function readSavedBanner(storage) {
  try {
    const raw = JSON.parse(storage?.getItem?.(KROGER_BANNER_KEY) || "null");
    if (!raw || typeof raw !== "object") return null;
    return { ...bannerById(raw.id || raw.oauth || raw.name), zip: raw.zip || "" };
  } catch {
    return null;
  }
}

export function saveBanner(storage, banner) {
  if (!storage || !banner) return;
  try {
    storage.setItem(KROGER_BANNER_KEY, JSON.stringify({ id: banner.id, name: banner.name, zip: banner.zip || "" }));
  } catch {
    /* private mode */
  }
}

export function sendToBannerCartLabel(bannerName) {
  return `Send to ${bannerName || "Kroger"} cart`;
}

export function openBannerCartLabel(bannerName) {
  return `Open ${bannerName || "Kroger"} cart`;
}
