import { browseDepartment } from "./departments";
import { stripPromoTags } from "./groceryScope";
import { classifyProduct, familyFromQuery, isNonGroceryProduct, productMatchesFamily } from "./stapleFamilies";
import type { BrowseFilters, BrowseProduct, BrowseSort, SizeClass } from "./types";

function displayBrand(brand: string): string {
  return stripPromoTags(brand.trim()) || brand.trim();
}

export function sizeClassOf(product: BrowseProduct): SizeClass | "unknown" {
  const size = product.packageSize;
  if (!size) {
    return "unknown";
  }
  if (size.dimension === "volume") {
    if (size.amount < 16) return "small";
    if (size.amount >= 64) return "bulk";
    return "standard";
  }
  if (size.dimension === "weight") {
    if (size.amount < 8) return "small";
    if (size.amount >= 32) return "bulk";
    return "standard";
  }
  if (size.amount <= 1) return "small";
  if (size.amount >= 12) return "bulk";
  return "standard";
}

function haystack(product: BrowseProduct): string {
  return `${product.name} ${product.brand} ${product.departmentName} ${product.subcategory ?? ""}`.toLowerCase();
}

function queryTokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1);
}

const STORE_WORDS = new Set(["kroger", "walmart", "aldi", "target", "meijer", "costco", "sam", "club"]);
const RELAXABLE = new Set(["ultra", "oxi", "boost", "max", "maximum", "advanced", "extra", "new", "traditional", "original"]);

/** Type words such as parmesan stay required. A family match is not a substitute for them. */
export function distinctiveTokens(query: string, relax = false): string[] {
  const tokens = queryTokens(query).filter((token) => !STORE_WORDS.has(token));
  const kept = relax ? tokens.filter((token) => !RELAXABLE.has(token)) : tokens;
  return kept.length ? kept : tokens;
}

export function broadenQuery(query: string): string {
  const relaxed = distinctiveTokens(query, true);
  const strict = distinctiveTokens(query, false);
  if (relaxed.join(" ") !== strict.join(" ")) return relaxed.join(" ");
  const head = relaxed.find((token) => token.length >= 4);
  return head && relaxed.length > 1 ? head : "";
}

function tokenHit(text: string, token: string): boolean {
  if (text.includes(token)) return true;
  if (token === "coke" || token === "cola" || token === "coca") return /coke|cola|coca/.test(text);
  return false;
}

export function filterProducts(products: BrowseProduct[], filters: BrowseFilters): BrowseProduct[] {
  const tokens = queryTokens(filters.query ?? "");
  const departmentId = filters.departmentId?.trim().toLowerCase();
  const subcategory = filters.subcategory?.trim().toLowerCase();
  const store = filters.store?.trim().toLowerCase();
  const brand = filters.brand?.trim().toLowerCase();
  const browsingOther = departmentId === "other";

  return products.filter((product) => {
    const aisle = browseDepartment(undefined, product.name, product.departmentId);
    if (!browsingOther && (aisle === "other" || isNonGroceryProduct(product))) {
      return false;
    }
    if (departmentId && departmentId !== "all" && aisle !== departmentId) {
      return false;
    }
    if (subcategory && (product.subcategory ?? "").toLowerCase() !== subcategory) {
      return false;
    }
    if (store) {
      const offered = product.offers.some((offer) => offer.storeName.toLowerCase() === store);
      if (!offered) {
        return false;
      }
    }
    if (brand && brandFold(product.brand) !== brandFold(brand)) {
      return false;
    }
    if (filters.onSale && !product.offers.some((offer) => offer.onSale && (!store || offer.storeName.toLowerCase() === store))) {
      return false;
    }
    if (filters.storeBrand && !product.storeBrand) {
      return false;
    }
    const price = store
      ? product.offers.find((offer) => offer.storeName.toLowerCase() === store)?.price
      : product.bestOffer.price;
    if (price === undefined) {
      return false;
    }
    if (filters.minPrice !== undefined && price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== undefined && price > filters.maxPrice) {
      return false;
    }
    if (filters.sizeClass && filters.sizeClass !== "any" && sizeClassOf(product) !== filters.sizeClass) {
      return false;
    }
    if (tokens.length > 0) {
      const familyId = familyFromQuery(filters.query ?? "");
      if (familyId && !productMatchesFamily(product, familyId)) return false;
      const text = haystack(product);
      const need = distinctiveTokens(filters.query ?? "");
      if (need.length && !need.every((token) => tokenHit(text, token))) return false;
    }
    return true;
  });
}

const STAPLE_AISLES = new Set(["dairy-eggs", "produce", "meat-seafood", "bakery"]);
const EVERYDAY_STAPLE =
  /\b(?:(?:whole|2%|1%|skim|fat[- ]free|vitamin d|reduced fat)\s+)?milk\b|\bbananas\b|\b(?:large |grade a )?eggs\b|\bchicken breasts?\b|\b(?:sandwich |white |wheat )?bread\b|\bcheddar(?:\s+cheese)?\b|\b(?:salted |unsalted )?butter\b|\b(?:gala |fuji |honeycrisp |red |green )?apples\b/i;
const EVERYDAY_FALSE_FRIEND =
  /\b(?:chocolate milk|almond milk|oat milk|soy milk|coconut milk|coffee milk|strawberry milk|banana milk|flavou?red milk|dry milk|powder(?:ed)? milk|milk powder|non[- ]dairy|milk chocolate|chocolate|candy|truffles?|mints?|advent calendar|cheese slices?|sliced cheese|shredded(?: cheese)?|cheese shreds?|cream cheese|american cheese|mexican blend|ghee|yogurt starter|deodorant|beauty|lotion|frozen dessert|banana bread|banana chips?|banana muffin|muffin mix|freeze[-\s]?dried|peanut butter|almond butter|cookie butter|cashew butter|sunflower butter|apple butter|pumpkin butter|pear butter|fruit butter|egg noodles?|eggnog|chicken broth|chicken soup|chicken of the sea|cat food|dog food|pet treat|cat treats?|chicken feed|scratch feed|waterer|scooper|apple juice|applesauce|apple sauce|caramel apples?|candy apples?|candied apples?|glazed apples?|chocolate apples?|affy tapple|apple pie|apple crisp|apple fritters?|apple cider|fried chicken|chicken wings?|banana boat|sunscreen|spf|dipping chocolate|purina|beyond eggs|ready rice|smoothie|protein shake|crunchy banana|bare fruit|contains milk|singles|epsom|bath salts?|body wash|shampoo|conditioner|milk protein|adaptable meals?|any'?tizers)\b/i;
const PREPARED_CHICKEN =
  /\b(?:bbq|barbecue|buffalo|teriyaki|parmesan|alfredo|fajita|breaded|nuggets?|tenders?|strips?|patt(?:y|ies)|rotisserie|deli|frozen|meals?|kits?|entrees?|seasoned|marinated|adaptable|fully cooked)\b/i;
const SPECIALTY_BREAD =
  /\b(?:focaccia|ciabatta|baguettes?|brioche|challah|pita|naan|tortillas?|flatbreads?|garlic bread|cheese bread|cheddar|jalape[nñ]os?|cinnamon|raisin|olive|onion|rosemary|herb)\b/i;
const SPECIALTY_BANANA = /\b(?:baby bananas?|plantains?|red bananas?|burro bananas?)\b/i;
const DAIRY_STAPLE_FALSE_FRIEND =
  /\b(?:singles|american|epsom|bath|soak|milk protein|body wash|shampoo|conditioner|soap|skin)\b/i;
const EVERYDAY_BRAND =
  /\b(?:kroger|great value|simple truth|private selection|market pantry|friendly farms|kirkwood|horizon|organic valley|dairy pure|eggland'?s best)\b/i;
const NICHE_DAIRY_BRAND =
  /\b(?:alta dena|1836 farms|crystal creamery|broguiere'?s?|alexandre family|glass bottle|creamline)\b/i;
const BULK_BUNDLE =
  /\b(?:bundle of|case of|multi[-\s]?packs?|value pack of)\b|\b(?:[2-9]\d|\d{3,})\s*(?:ct|count|pk|pack)\b/i;
const STAPLE_LEAD: Array<{ test: RegExp; order: number }> = [
  { test: /\b2%\s+(?:reduced fat\s+)?milk\b/i, order: 0 },
  { test: /\bwhole\s+milk\b/i, order: 1 },
  { test: /\bbananas\b/i, order: 2 },
  { test: /\b(?:large |grade a )?eggs\b/i, order: 3 },
  { test: /\bchicken breasts?\b/i, order: 4 },
  { test: /\b(?:sandwich |white |wheat )?bread\b/i, order: 5 },
  { test: /\b(?:salted |unsalted )?butter\b/i, order: 6 },
  { test: /\bcheddar(?:\s+cheese)?\b/i, order: 7 },
  { test: /\b(?:gala |fuji |honeycrisp |red |green )?apples\b/i, order: 8 },
  { test: /\b(?:1%|skim|fat[- ]free|vitamin d|reduced fat)\s+milk\b|\bmilk\b/i, order: 9 },
];

function stapleText(product: Pick<BrowseProduct, "name" | "brand"> & { catalogName?: string; familyName?: string }): string {
  return `${product.name} ${product.catalogName ?? ""} ${product.familyName ?? ""} ${product.brand}`;
}

function stapleAisle(product: Pick<BrowseProduct, "name" | "departmentId">): string {
  const stored = (product.departmentId || "").trim().toLowerCase();
  if (stored && stored !== "other") return stored;
  return browseDepartment(undefined, product.name, product.departmentId);
}

export function isEverydayStapleProduct(
  product: Pick<BrowseProduct, "name" | "brand" | "departmentId"> & { catalogName?: string; familyName?: string }
): boolean {
  const aisle = stapleAisle(product);
  if (!STAPLE_AISLES.has(aisle)) return false;
  const text = stapleText(product);
  if (!EVERYDAY_STAPLE.test(text) || EVERYDAY_FALSE_FRIEND.test(text)) return false;
  if (/\bmilk\b/i.test(text) && aisle !== "dairy-eggs") return false;
  if (/\bmilk\b/i.test(text) && /\b(?:cheese|yogurt|chocolate|candy|cookie|cracker|powder|ghee|starter)\b/i.test(text)) {
    return false;
  }
  if (/\bmilk\b/i.test(text) && DAIRY_STAPLE_FALSE_FRIEND.test(text)) return false;
  if (/\bbutter\b/i.test(text) && aisle !== "dairy-eggs") return false;
  if (/\bbutter\b/i.test(text) && /\b(?:apple|pumpkin|pear|fruit|cashew|sunflower|peanut|almond|cookie)\b/i.test(text)) {
    return false;
  }
  if (/\bapples?\b/i.test(text) && /\b(?:caramel|candy|candied|glazed|chocolate|tapple|pie|crisp|fritter|cider|butter)\b/i.test(text)) {
    return false;
  }
  if (/\bchicken breasts?\b/i.test(text) && PREPARED_CHICKEN.test(text)) return false;
  if (/\bbread\b/i.test(text) && SPECIALTY_BREAD.test(text)) return false;
  return true;
}

function stapleEverydayScore(
  product: Pick<BrowseProduct, "name" | "brand"> & { catalogName?: string; familyName?: string; sizeLabel?: string }
): number {
  const name = `${product.catalogName ?? ""} ${product.name}`.trim();
  const text = `${name} ${product.brand} ${product.sizeLabel ?? ""}`;
  let score = 0;
  if (EVERYDAY_BRAND.test(text)) score += 40;
  if (NICHE_DAIRY_BRAND.test(text)) score -= 30;
  if (/\b(?:1\s*gal(?:lon)?|128\s*(?:fl\.?\s*)?oz)\b/i.test(text)) score += 12;
  if (/\b(?:0\.5|1\/2|half)\s*gal(?:lon)?|64\s*(?:fl\.?\s*)?oz\b/i.test(text)) score += 10;
  if (/\b12\s*(?:ct|count|pk|pack)\b/i.test(text)) score += 10;
  if (/^(?:fresh\s+)?(?:organic\s+)?bananas$/i.test(product.name.trim()) || /\bfresh bunch\b/i.test(text)) score += 30;
  if (SPECIALTY_BANANA.test(text)) score -= 40;
  if (/\b(?:salted|unsalted)\s+butter\b/i.test(text)) score += 16;
  if (/\b(?:block|sharp)\s+cheddar\b|\bcheddar(?:\s+cheese)?\s+block\b/i.test(text)) score += 12;
  if (/\b(?:gala|fuji|honeycrisp)\s+apples?\b/i.test(text)) score += 16;
  if (/\bboneless(?:\s+skinless)?\s+chicken breasts?\b/i.test(text)) score += 20;
  if (/\b(?:sandwich|white|wheat|honey wheat|whole grain)\s+bread\b/i.test(text)) score += 16;
  score -= Math.min(18, Math.floor(product.name.length / 14));
  return score;
}

function stapleLeadOrder(product: Pick<BrowseProduct, "name"> & { catalogName?: string; familyName?: string }): number {
  const text = `${product.catalogName ?? ""} ${product.name} ${product.familyName ?? ""}`;
  return STAPLE_LEAD.find((entry) => entry.test.test(text))?.order ?? 50;
}

function interleaveEverydayStaples<T extends BrowseProduct>(products: T[]): T[] {
  const buckets: T[][] = Array.from({ length: 10 }, () => []);
  const staples: T[] = [];
  const rest: T[] = [];
  for (const product of products) {
    if (!isEverydayStapleProduct(product) || isBulkBrowseItem(product)) {
      rest.push(product);
      continue;
    }
    staples.push(product);
    const order = stapleLeadOrder(product);
    if (order >= 0 && order < buckets.length) buckets[order]!.push(product);
  }
  for (const bucket of buckets) {
    bucket.sort(
      (left, right) =>
        stapleEverydayScore(right) - stapleEverydayScore(left) ||
        left.name.localeCompare(right.name) ||
        left.id.localeCompare(right.id)
    );
  }
  const lead: T[] = [];
  const seen = new Set<string>();
  let placed = true;
  while (placed) {
    placed = false;
    for (const bucket of buckets) {
      const next = bucket.shift();
      if (!next || seen.has(next.id)) continue;
      seen.add(next.id);
      lead.push(next);
      placed = true;
    }
  }
  for (const product of staples) {
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    lead.push(product);
  }
  return [...lead, ...rest.filter((product) => !seen.has(product.id))];
}

function isBulkBrowseItem(product: BrowseProduct): boolean {
  const name = `${product.name} ${product.sizeLabel ?? ""}`;
  if (BULK_BUNDLE.test(name)) return true;
  const price = product.bestOffer?.price ?? 0;
  return price > 40;
}

function emptyQueryStapleRank(product: BrowseProduct): number {
  if (isBulkBrowseItem(product)) return 0;
  if (isEverydayStapleProduct(product)) return 3;
  const aisle = browseDepartment(undefined, product.name, product.departmentId);
  if (aisle === "pet" || aisle === "other" || aisle === "household" || aisle === "personal-care") return 1;
  return classifyProduct(product) ? 2 : 1;
}

function relevance(product: BrowseProduct, tokens: string[]): number {
  if (tokens.length === 0) {
    return 0;
  }
  const name = product.name.toLowerCase();
  const brand = product.brand.toLowerCase();
  let score = 0;
  if (tokens.every((token) => name.includes(token))) {
    score += 5;
  }
  if (name.startsWith(tokens[0] ?? "")) {
    score += 2;
  }
  if (tokens.some((token) => brand.includes(token))) {
    score += 1;
  }
  return score;
}

function unitPriceValue(product: BrowseProduct, store?: string): number {
  const offer = store
    ? product.offers.find((entry) => entry.storeName.toLowerCase() === store.toLowerCase())
    : product.bestOffer;
  if (!offer) {
    return Number.POSITIVE_INFINITY;
  }
  return offer.unitPrice ?? Number.POSITIVE_INFINITY;
}

function shelfPrice(product: BrowseProduct, store?: string): number {
  if (!store) {
    return product.bestOffer.price;
  }
  return (
    product.offers.find((offer) => offer.storeName.toLowerCase() === store.toLowerCase())?.price ??
    Number.POSITIVE_INFINITY
  );
}

export function sortProducts<T extends BrowseProduct>(
  products: T[],
  sort: BrowseSort,
  filters: BrowseFilters = {}
): T[] {
  const tokens = queryTokens(filters.query ?? "");
  const store = filters.store?.trim();
  const copy = [...products];
  copy.sort((a, b) => {
    if (sort === "name") {
      return a.name.localeCompare(b.name) || a.brand.localeCompare(b.brand);
    }
    if (sort === "unitPrice") {
      return unitPriceValue(a, store) - unitPriceValue(b, store) || shelfPrice(a, store) - shelfPrice(b, store);
    }
    if (sort === "onSale") {
      const saleA = a.offers.some((offer) => offer.onSale) ? 0 : 1;
      const saleB = b.offers.some((offer) => offer.onSale) ? 0 : 1;
      return saleA - saleB || shelfPrice(a, store) - shelfPrice(b, store);
    }
    if (sort === "relevance") {
      const delta = relevance(b, tokens) - relevance(a, tokens);
      if (delta !== 0) {
        return delta;
      }
      if (tokens.length === 0) {
        const staple = emptyQueryStapleRank(b) - emptyQueryStapleRank(a);
        if (staple !== 0) {
          return staple;
        }
        if (emptyQueryStapleRank(a) === 3) {
          const lead = stapleLeadOrder(a) - stapleLeadOrder(b);
          if (lead !== 0) {
            return lead;
          }
        }
        const stocked = (b.offers?.length ?? 0) - (a.offers?.length ?? 0);
        if (stocked !== 0) {
          return stocked;
        }
        return a.name.localeCompare(b.name) || a.brand.localeCompare(b.brand) || a.id.localeCompare(b.id);
      }
    }
    return shelfPrice(a, store) - shelfPrice(b, store) || a.name.localeCompare(b.name);
  });
  if (sort === "relevance" && tokens.length === 0) {
    return interleaveEverydayStaples(copy);
  }
  return copy;
}

function foldBrowseKey(value: string | undefined): string {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function mergeBrowseOffers(left: BrowseProduct["offers"], right: BrowseProduct["offers"]): BrowseProduct["offers"] {
  const byStore = new Map<string, BrowseProduct["offers"][number]>();
  for (const offer of [...left, ...right]) {
    const key = offer.storeName.trim().toLowerCase();
    const existing = byStore.get(key);
    if (!existing || offer.price < existing.price) {
      byStore.set(key, offer);
    }
  }
  return [...byStore.values()].sort((a, b) => a.price - b.price || a.storeName.localeCompare(b.storeName));
}

/**
 * Drop repeated ids, then collapse rows that share a name, brand, and size.
 * Different brands or pack sizes stay separate so Large Eggs 12 ct and 18 ct
 * do not become one card.
 */
export function collapseNearDuplicateProducts<T extends BrowseProduct>(products: T[]): T[] {
  const seenIds = new Set<string>();
  const byKey = new Map<string, T>();
  const order: string[] = [];
  for (const product of products) {
    if (!product?.id || seenIds.has(product.id)) {
      continue;
    }
    seenIds.add(product.id);
    const key = `${foldBrowseKey(product.name)}|${foldBrowseKey(product.brand)}|${foldBrowseKey(product.sizeLabel)}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, product);
      order.push(key);
      continue;
    }
    const offers = mergeBrowseOffers(existing.offers, product.offers);
    const bestOffer = [...offers].sort((a, b) => a.price - b.price || a.storeName.localeCompare(b.storeName))[0] ?? existing.bestOffer;
    byKey.set(key, { ...existing, offers, bestOffer });
  }
  return order.map((key) => byKey.get(key)!);
}

export function paginateProducts<T>(
  products: T[],
  offset: number,
  limit: number
): { items: T[]; total: number; nextCursor: string | null } {
  const start = Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0;
  const size = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 24;
  const items = products.slice(start, start + size);
  const next = start + size < products.length ? String(start + size) : null;
  return { items, total: products.length, nextCursor: next };
}

export type BrowseFacets = {
  brands: string[];
  stores: string[];
  subcategories: string[];
};

function brandFold(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9'%. ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function preferBrand(current: string, next: string): string {
  const currentAmp = current.includes("&");
  const nextAmp = next.includes("&");
  if (nextAmp && !currentAmp) return next;
  if (currentAmp && !nextAmp) return current;
  return current.length <= next.length ? current : next;
}

export function facetsFor(products: BrowseProduct[]): BrowseFacets {
  const brands = new Map<string, string>();
  const stores = new Set<string>();
  const subcategories = new Set<string>();
  for (const product of products) {
    const brand = displayBrand(product.brand);
    if (brand) {
      const key = brandFold(brand);
      const current = brands.get(key);
      brands.set(key, current ? preferBrand(current, brand) : brand);
    }
    if (product.subcategory) {
      subcategories.add(product.subcategory);
    }
    for (const offer of product.offers) {
      stores.add(offer.storeName);
    }
  }
  const sort = (values: Set<string>) => [...values].sort((a, b) => a.localeCompare(b));
  return {
    brands: [...brands.values()].sort((a, b) => a.localeCompare(b)),
    stores: sort(stores),
    subcategories: sort(subcategories),
  };
}
