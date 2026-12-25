import {
  formatUnitPrice,
  parsePackageSize,
  type ParsedPackageSize,
} from "./packageSize";
import { LAST_SEEN_FRESH_MS } from "./pricing/priceAge";
import { groceryWordTokens, isFlavorToken, stemGroceryToken } from "./productSearchQuery";

export type PricedOffer = {
  name: string;
  price: number;
  storeName: string;
  brand?: string;
  size?: string;
  /** When this shelf price was last seen. Ranking uses it only as a close-price tiebreaker. */
  lastUpdated?: Date | string | null;
  updatedAt?: Date | string | null;
  priceSeenAt?: Date | string | null;
  seenAt?: Date | string | null;
};

/** Close enough that a fresher shelf price may win. Larger gaps still pick the cheaper offer. */
export const CLOSE_PRICE_RATIO = 0.02;
export const CLOSE_PRICE_ABS = 0.05;
/** A $0.05 gap is only "tiny" when it is also a small share of the higher price. */
const CLOSE_PRICE_ABS_RATIO = 0.05;

/**
 * Matching rule
 * -------------
 * The searched item should be the product itself, not a flavor or ingredient
 * baked into a different food.
 *
 * A name is the product itself when its content words end with the query
 * ("Clover Honey", "Whole Milk", "Large Eggs"), or the only words after the
 * query are form / cut / diet words (breast, sliced, organic, roasted, …).
 * Container words at the very end (jar, bottle, bag, box) are ignored.
 *
 * It is a modifier when a different food follows the query ("Honey Nut
 * Cheerios", "Honey Roasted Peanuts", "chicken broth", "egg noodles",
 * "bread crumbs", "milk chocolate") or when flavored / flavor / style /
 * scented / infused follows the query. Modifier rows are used only when no
 * product-itself row matched the same keyword set.
 *
 * Tokens are whole words with a light plural stem, so "honey" does not match
 * "Honeycrisp" and "egg" does match "eggs".
 *
 * Price rule
 * ----------
 * Keyword strength still comes first (full name, then without a generic
 * trailing word such as Cereal, then the first two words). Inside the
 * strongest set:
 *
 * 1. If the list item names a size ("gallon of milk", "12 ct eggs"), pick the
 *    package closest to that size in the same dimension. Ties break on shelf
 *    price, because that is what the shopper pays for the package they asked
 *    for. A better unit price on the wrong size does not win.
 * 2. If the list item does not name a size, and both packages share a
 *    dimension (volume, weight, or count), pick the lower unit price. A half
 *    gallon must not beat a gallon just because the sticker is lower. Eggs
 *    and other counted items use price per each.
 * 3. Otherwise (no parseable size, or mixed dimensions) compare shelf price,
 *    then store name, then product name.
 * 4. When role, flavor, and size already tie and the compared prices sit
 *    inside a tiny margin, prefer the offer seen in the last 24 hours over a
 *    stale one. A larger price gap still picks the cheaper item.
 */

export type MatchRole = "product" | "modifier" | "none";

const FORM = new Set(
  [
    "breast",
    "thigh",
    "wing",
    "drumstick",
    "tender",
    "tenderloin",
    "fillet",
    "filet",
    "steak",
    "chop",
    "roast",
    "ground",
    "patty",
    "strip",
    "loin",
    "rib",
    "leg",
    "quarter",
    "boneless",
    "skinless",
    "trimmed",
    "sliced",
    "shredded",
    "diced",
    "chopped",
    "minced",
    "crushed",
    "grated",
    "whole",
    "white",
    "wheat",
    "sourdough",
    "rye",
    "sandwich",
    "organic",
    "natural",
    "pure",
    "raw",
    "original",
    "plain",
    "regular",
    "classic",
    "fresh",
    "frozen",
    "dried",
    "canned",
    "unsalted",
    "salted",
    "sweet",
    "unsweetened",
    "creamy",
    "crunchy",
    "chunky",
    "smooth",
    "chunk",
    "spear",
    "floret",
    "stalk",
    "clove",
    "slice",
    "extra",
    "large",
    "medium",
    "small",
    "jumbo",
    "grade",
    "baby",
    "mini",
    "lowfat",
    "skim",
    "reduced",
    "fat",
    "free",
    "low",
    "sodium",
    "roasted",
    "glazed",
    "baked",
    "smoked",
    "grilled",
    "fried",
    "toasted",
    "whipped",
    "cultured",
    "seedless",
    "pitted",
    "spread",
    "wedge",
  ].map((word) => stemGroceryToken(word))
);

const FLAVOR = new Set(
  ["flavored", "flavor", "flavour", "flavoured", "scented", "infused", "flavoring", "style"].map(
    (word) => stemGroceryToken(word)
  )
);

const PACKAGING = new Set(
  [
    "jar",
    "bottle",
    "jug",
    "carton",
    "bag",
    "box",
    "can",
    "pouch",
    "tub",
    "container",
    "package",
    "pkg",
    "roll",
    "stick",
    "tin",
    "canister",
  ].map((word) => stemGroceryToken(word))
);

const ROLE_RANK: Record<MatchRole, number> = {
  product: 0,
  modifier: 1,
  none: 2,
};

function contentTokens(text: string): string[] {
  return groceryWordTokens(text).map((token) => stemGroceryToken(token));
}

/** Brand and extra query words beat a cheaper lookalike from another pack. */
function queryAffinity(query: string, offer: PricedOffer): number {
  const wanted = contentTokens(query);
  if (!wanted.length) return 0;
  const haystack = new Set(contentTokens(`${offer.name} ${offer.brand ?? ""}`));
  return wanted.filter((token) => haystack.has(token)).length;
}

function stripTrailingPackaging(tokens: string[]): string[] {
  const copy = [...tokens];
  while (copy.length > 1 && PACKAGING.has(copy[copy.length - 1] ?? "")) {
    copy.pop();
  }
  return copy;
}

function containsAll(haystack: string[], needle: string[]): boolean {
  if (needle.length === 0) {
    return false;
  }
  const counts = new Map<string, number>();
  for (const token of haystack) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  for (const token of needle) {
    const left = counts.get(token) ?? 0;
    if (left <= 0) {
      return false;
    }
    counts.set(token, left - 1);
  }
  return true;
}

function lastPhraseIndex(haystack: string[], needle: string[]): number {
  if (needle.length === 0 || needle.length > haystack.length) {
    return -1;
  }
  let found = -1;
  for (let index = 0; index <= haystack.length - needle.length; index += 1) {
    let matches = true;
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (haystack[index + offset] !== needle[offset]) {
        matches = false;
        break;
      }
    }
    if (matches) {
      found = index;
    }
  }
  return found;
}

export function matchRole(query: string, productName: string): MatchRole {
  const rawQuery = contentTokens(query);
  const queryTokens = rawQuery.filter((token) => !isFlavorToken(token));
  const tokens = queryTokens.length ? queryTokens : rawQuery;
  const productTokens = stripTrailingPackaging(contentTokens(productName));
  if (tokens.length === 0 || !containsAll(productTokens, tokens)) {
    return "none";
  }

  const index = lastPhraseIndex(productTokens, tokens);
  if (index < 0) {
    return "modifier";
  }

  const after = productTokens.slice(index + tokens.length);
  if (after.length === 0) {
    return "product";
  }
  if (after.some((token) => FLAVOR.has(token))) {
    return "modifier";
  }
  if (after.every((token) => FORM.has(token) || isFlavorToken(token))) {
    return "product";
  }
  return "modifier";
}

const STRICT_HEADS = new Set(["cream cheese", "protein powder", "orange juice", "pop tart"]);

/** These queries are the product itself. A flavor of something else is not a match. */
export function requiresOwnHead(query: string): boolean {
  const tokens = contentTokens(query);
  if (tokens.length < 2) return false;
  const phrase = tokens.filter((token) => !isFlavorToken(token)).join(" ");
  return STRICT_HEADS.has(phrase);
}

/** How many requested flavors this product actually has. Higher is closer. */
export function flavorOverlap(query: string, productName: string): number {
  const wanted = contentTokens(query).filter((token) => isFlavorToken(token));
  if (!wanted.length) return 0;
  const have = new Set(contentTokens(productName));
  return wanted.filter((token) => have.has(token)).length;
}

const VARIABLE_WEIGHT_RANGE = /\d+(?:\.\d+)?\s*[-–—]\s*\d+(?:\.\d+)?\s*(?:lbs?|pounds?|oz|ounces?)\b/i;

export function packageSizeOf(
  name: string,
  size?: string
): ParsedPackageSize | null {
  const fromName = parsePackageSize(name);
  const fromField = size?.trim() ? parsePackageSize(size) : null;
  // Tray ranges such as "1.0 - 3.3 lb" are the shopper-facing pack. A size
  // field that stored the average ounces as pounds must not win.
  if (fromName && VARIABLE_WEIGHT_RANGE.test(name) && fromName.dimension === "weight") {
    return fromName;
  }
  if (fromField && size && VARIABLE_WEIGHT_RANGE.test(size) && fromField.dimension === "weight") {
    return fromField;
  }
  return fromField ?? fromName;
}

export function unitPriceForProduct(
  price: number,
  name: string,
  size?: string
): { unitPrice: number; unitPriceText: string } | null {
  const parsed = packageSizeOf(name, size);
  if (!parsed) {
    return null;
  }
  return formatUnitPrice(price, parsed);
}

function sizeDistance(
  requested: ParsedPackageSize,
  actual: ParsedPackageSize | null
): number {
  if (!actual || actual.dimension !== requested.dimension || requested.amount <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.abs(actual.amount - requested.amount) / requested.amount;
}

function compareShelf(a: PricedOffer, b: PricedOffer): number {
  if (a.price !== b.price) {
    return a.price - b.price;
  }
  const storeCmp = a.storeName.localeCompare(b.storeName);
  if (storeCmp !== 0) {
    return storeCmp;
  }
  return a.name.localeCompare(b.name);
}

function seenAtMs(offer: PricedOffer): number | null {
  for (const value of [offer.priceSeenAt, offer.lastUpdated, offer.seenAt, offer.updatedAt]) {
    if (value == null || value === "") continue;
    const at = value instanceof Date ? value.getTime() : Date.parse(String(value));
    if (Number.isFinite(at)) return at;
  }
  return null;
}

/**
 * Two prices are a tie for the freshness check when they differ by at most 2%,
 * or by at most $0.05 without that nickel being a large share of the price.
 * $0.10/oz vs $0.14/oz is not close. $3.99 vs $4.02 is close.
 */
export function pricesWithinTinyMargin(left: number, right: number): boolean {
  if (!Number.isFinite(left) || !Number.isFinite(right)) return false;
  const gap = Math.abs(left - right);
  if (gap <= 1e-9) return true;
  const hi = Math.max(Math.abs(left), Math.abs(right));
  if (!(hi > 0)) return false;
  const ratio = gap / hi;
  if (ratio <= CLOSE_PRICE_RATIO) return true;
  return gap <= CLOSE_PRICE_ABS && ratio <= CLOSE_PRICE_ABS_RATIO;
}

/** Negative when `a` is the fresher offer. Zero when age cannot decide. */
export function comparePriceFreshness(a: PricedOffer, b: PricedOffer, now: Date = new Date()): number {
  const aAt = seenAtMs(a);
  const bAt = seenAtMs(b);
  if (aAt == null || bAt == null) return 0;
  const aStale = now.getTime() - aAt > LAST_SEEN_FRESH_MS;
  const bStale = now.getTime() - bAt > LAST_SEEN_FRESH_MS;
  if (aStale === bStale) return 0;
  return aStale ? 1 : -1;
}

function compareClosePrice(
  a: PricedOffer,
  b: PricedOffer,
  left: number,
  right: number,
  now: Date
): number {
  if (!pricesWithinTinyMargin(left, right)) {
    return left - right;
  }
  const fresh = comparePriceFreshness(a, b, now);
  if (fresh !== 0) {
    return fresh;
  }
  if (left !== right) {
    return left - right;
  }
  return compareShelf(a, b);
}

/**
 * Orders two catalog rows for one grocery line. Lower is the better offer.
 * See the matching and price rules at the top of this file.
 */
export function compareProductOffers(
  query: string,
  a: PricedOffer,
  b: PricedOffer,
  now: Date = new Date()
): number {
  const roleCmp = ROLE_RANK[matchRole(query, a.name)] - ROLE_RANK[matchRole(query, b.name)];
  if (roleCmp !== 0) {
    return roleCmp;
  }
  const flavorCmp = flavorOverlap(query, b.name) - flavorOverlap(query, a.name);
  if (flavorCmp !== 0) {
    return flavorCmp;
  }
  const affinityCmp = queryAffinity(query, b) - queryAffinity(query, a);
  if (affinityCmp !== 0) {
    return affinityCmp;
  }

  const requested = parsePackageSize(query);
  const sizeA = packageSizeOf(a.name, a.size);
  const sizeB = packageSizeOf(b.name, b.size);

  if (requested) {
    const distA = sizeDistance(requested, sizeA);
    const distB = sizeDistance(requested, sizeB);
    if (Number.isFinite(distA) || Number.isFinite(distB)) {
      if (distA !== distB) {
        return distA - distB;
      }
      return compareClosePrice(a, b, a.price, b.price, now);
    }
  }

  if (
    sizeA &&
    sizeB &&
    sizeA.dimension === sizeB.dimension &&
    sizeA.amount > 0 &&
    sizeB.amount > 0
  ) {
    const unitA = a.price / sizeA.amount;
    const unitB = b.price / sizeB.amount;
    return compareClosePrice(a, b, unitA, unitB, now);
  }

  return compareClosePrice(a, b, a.price, b.price, now);
}
