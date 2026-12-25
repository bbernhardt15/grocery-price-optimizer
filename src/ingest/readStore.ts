import mongoose from "mongoose";
import type { CatalogProduct } from "../optimizeGroceryList";
import { parseGroceryUnit } from "../pricing/parseGroceryUnit";
import type { RawCatalogRecord } from "../catalog/types";
import { escapeRegex } from "../escapeRegex";
import { browseDepartment, DAIRY_FALSE_FRIEND, MISFILED_GROCERY_NAME } from "../catalog/departments";
import { stripPromoTags } from "../catalog/groceryScope";
import { ingestConfig } from "./config";
import { CatalogMaster, CatalogOffer, type CatalogMasterDoc, type CatalogOfferDoc } from "./models";

function stripBrandQuotes(brand: string): string {
  return stripPromoTags(brand.trim()) || brand.trim();
}

function tokensOf(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1);
}

function matchesTokens(name: string, brand: string, tokens: string[]): boolean {
  const haystack = `${name} ${brand}`.toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

const GROCERY_DEPARTMENTS = [
  "produce",
  "dairy-eggs",
  "meat-seafood",
  "bakery",
  "deli",
  "pantry",
  "frozen",
  "snacks",
  "beverages",
  "breakfast",
  "baby",
  "household",
  "personal-care",
  "pet",
];

/** Everyday grocery staples. False friends such as Banana Boat or Beyond Eggs stay out. */
const STAPLE_AISLES = new Set(["dairy-eggs", "produce", "meat-seafood", "bakery"]);
const EVERYDAY_STAPLE_NAME =
  /\b(?:(?:whole|2%|1%|skim|fat[- ]free|vitamin d|reduced fat)\s+milk|milk|bananas|large eggs|grade a eggs|eggs|chicken breasts?|sandwich bread|bread|cheddar cheese|cheddar|salted butter|unsalted butter|butter|gala apples|apples)\b/i;
const EVERYDAY_STAPLE_FALSE_FRIEND =
  /\b(?:banana boat|sunscreen|spf|lotion|deodorant|dipping chocolate|cat treats?|purina|beyond eggs|ready rice|smoothie|protein shake|muffin mix|banana bread|banana chips?|peanut butter|almond butter|cashew butter|sunflower butter|apple butter|pumpkin butter|pear butter|fruit butter|egg noodles?|chocolate milk|almond milk|oat milk|soy milk|coconut milk|coffee milk|strawberry milk|milk chocolate|chocolate|candy|truffles?|mints?|advent calendar|cheese slices?|shredded cheese|cheese shreds?|cream cheese|dry milk|milk powder|ghee|yogurt starter|non[- ]dairy|frozen dessert|contains milk|caramel apples?|candy apples?|candied apples?|glazed apples?|chocolate apples?|affy tapple|apple pie|apple crisp|apple fritters?|apple cider|singles|epsom|bath salts?|body wash|shampoo|conditioner|milk protein|adaptable meals?|any'?tizers)\b/i;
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

function isEverydayStapleMaster(name: string, brand: string, departmentId?: string): boolean {
  const aisle = (departmentId || "").trim().toLowerCase();
  if (aisle && !STAPLE_AISLES.has(aisle)) return false;
  const text = `${name} ${brand}`;
  if (!EVERYDAY_STAPLE_NAME.test(text) || EVERYDAY_STAPLE_FALSE_FRIEND.test(text)) return false;
  if (/\bmilk\b/i.test(text) && aisle && aisle !== "dairy-eggs") return false;
  if (/\bmilk\b/i.test(text) && /\b(?:cheese|yogurt|chocolate|candy|powder|ghee|starter)\b/i.test(text)) return false;
  if (/\bmilk\b/i.test(text) && DAIRY_STAPLE_FALSE_FRIEND.test(text)) return false;
  if (/\bbutter\b/i.test(text) && aisle && aisle !== "dairy-eggs") return false;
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

function stapleEverydayScore(name: string, brand: string, size?: string): number {
  const text = `${name} ${brand} ${size ?? ""}`;
  let score = 0;
  if (EVERYDAY_BRAND.test(text)) score += 40;
  if (NICHE_DAIRY_BRAND.test(text)) score -= 30;
  if (/\b(?:1\s*gal(?:lon)?|128\s*(?:fl\.?\s*)?oz)\b/i.test(text)) score += 12;
  if (/\b(?:0\.5|1\/2|half)\s*gal(?:lon)?|64\s*(?:fl\.?\s*)?oz\b/i.test(text)) score += 10;
  if (/\b12\s*(?:ct|count|pk|pack)\b/i.test(text)) score += 10;
  if (/^(?:fresh\s+)?(?:organic\s+)?bananas$/i.test(name.trim()) || /\bfresh bunch\b/i.test(text)) score += 30;
  if (SPECIALTY_BANANA.test(text)) score -= 40;
  if (/\b(?:salted|unsalted)\s+butter\b/i.test(text)) score += 16;
  if (/\b(?:block|sharp)\s+cheddar\b|\bcheddar(?:\s+cheese)?\s+block\b/i.test(text)) score += 12;
  if (/\b(?:gala|fuji|honeycrisp)\s+apples?\b/i.test(text)) score += 16;
  if (/\bboneless(?:\s+skinless)?\s+chicken breasts?\b/i.test(text)) score += 20;
  if (/\b(?:sandwich|white|wheat|honey wheat|whole grain)\s+bread\b/i.test(text)) score += 16;
  score -= Math.min(18, Math.floor(name.length / 14));
  return score;
}

const STAPLE_LEAD: Array<{ test: RegExp; order: number }> = [
  { test: /\b2%\s+(?:reduced fat\s+)?milk\b/i, order: 0 },
  { test: /\bwhole\s+milk\b/i, order: 1 },
  { test: /\bbananas?\b/i, order: 2 },
  { test: /\b(?:large |grade a )?eggs\b/i, order: 3 },
  { test: /\bchicken breasts?\b/i, order: 4 },
  { test: /\b(?:sandwich |white |wheat )?bread\b/i, order: 5 },
  { test: /\b(?:salted |unsalted )?butter\b/i, order: 6 },
  { test: /\bcheddar(?:\s+cheese)?\b/i, order: 7 },
  { test: /\b(?:gala |fuji |honeycrisp |red |green )?apples\b/i, order: 8 },
  { test: /\b(?:1%|skim|fat[- ]free|vitamin d|reduced fat)\s+milk\b|\bmilk\b/i, order: 9 },
];

function stapleLeadOrder(name: string): number {
  return STAPLE_LEAD.find((entry) => entry.test.test(name))?.order ?? 50;
}

function interleaveStapleMasters(masters: CatalogMasterDoc[]): CatalogMasterDoc[] {
  const buckets: CatalogMasterDoc[][] = Array.from({ length: 10 }, () => []);
  const leftover: CatalogMasterDoc[] = [];
  for (const master of masters) {
    const order = stapleLeadOrder(master.name);
    if (order >= 0 && order < buckets.length) buckets[order]!.push(master);
    else leftover.push(master);
  }
  for (const bucket of buckets) {
    bucket.sort(
      (left, right) =>
        stapleEverydayScore(right.name, right.brand, right.size) - stapleEverydayScore(left.name, left.brand, left.size) ||
        left.name.localeCompare(right.name) ||
        left.key.localeCompare(right.key)
    );
  }
  const lead: CatalogMasterDoc[] = [];
  let placed = true;
  while (placed) {
    placed = false;
    for (const bucket of buckets) {
      const next = bucket.shift();
      if (!next) continue;
      lead.push(next);
      placed = true;
    }
  }
  return [...lead, ...leftover];
}

/** `$in`/`null` can use the scope indexes; `$ne: true` cannot. */
const IN_SCOPE = { $in: [false, null] };

/** Shopper browse and search omit Other unless that aisle was asked for. */
function departmentClause(departmentId?: string): Record<string, unknown> {
  if (departmentId && departmentId !== "all") {
    return { departmentId };
  }
  return { departmentId: { $in: GROCERY_DEPARTMENTS } };
}

function chunkKeys(keys: string[], size = 80): string[][] {
  const chunks: string[][] = [];
  for (let index = 0; index < keys.length; index += size) {
    chunks.push(keys.slice(index, index + size));
  }
  return chunks;
}

async function findOffersForKeys(
  keys: string[],
  extra: Record<string, unknown>
): Promise<CatalogOfferDoc[]> {
  if (keys.length === 0) return [];
  const found: CatalogOfferDoc[] = [];
  // Sequential batches keep a cold unindexed Mongo from starving concurrent
  // browse hydrations the way Promise.all of large $in scans did after deploy.
  for (const batch of chunkKeys(keys, 40)) {
    let rows: CatalogOfferDoc[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        rows = await CatalogOffer.find({
          productKey: { $in: batch },
          status: LIVE_STATUS,
          outOfScope: IN_SCOPE,
          ...extra,
        })
          .select(OFFER_FIELDS)
          .lean<CatalogOfferDoc[]>();
        break;
      } catch (error) {
        if (attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 30 * (attempt + 1)));
      }
    }
    found.push(...rows);
  }
  return found;
}

const FOOD_AISLES = new Set([
  "produce",
  "dairy-eggs",
  "meat-seafood",
  "bakery",
  "deli",
  "pantry",
  "frozen",
  "snacks",
  "beverages",
  "breakfast",
]);

const MASTER_FIELDS = "key upc name brand imageUrls departmentId subcategory categoryPaths size familyKey familyName variantLabel";

/** Live shelf rows. `$in` can use the status indexes; `$ne: discontinued` cannot. */
const LIVE_STATUS = { $in: ["active", "stale"] as Array<"active" | "stale"> };

function keepBrowseName(name: string, departmentId?: string): boolean {
  const food = !departmentId || departmentId === "all" || FOOD_AISLES.has(departmentId);
  if (food) return !MISFILED_GROCERY_NAME.test(name);
  return !/^\s*\*+\s*discontinued/i.test(name);
}
const OFFER_FIELDS = "productKey storeName price priceSource retailerItemId locationId zip size onSale availability productUrl";

async function findDepartmentMasters(
  departmentId: string,
  visible: Record<string, unknown>,
  limit: number
): Promise<CatalogMasterDoc[]> {
  return CatalogMaster.find({ departmentId, ...visible })
    .sort({ name: 1, key: 1 })
    .limit(limit)
    .select(MASTER_FIELDS)
    .lean<CatalogMasterDoc[]>();
}

async function findMasters(scope: { departmentId?: string; query?: string }, maxScan?: number): Promise<CatalogMasterDoc[]> {
  const config = ingestConfig();
  const limit = Math.max(24, Math.min(config.browseScan, Math.floor(maxScan ?? config.browseScan)));
  const tokens = tokensOf(scope.query ?? "");
  const visible = { status: LIVE_STATUS, outOfScope: IN_SCOPE };
  const department = departmentClause(scope.departmentId);
  if (tokens.length > 0) {
    try {
      const found = await CatalogMaster.find(
        {
          $text: { $search: tokens.join(" ") },
          ...visible,
          ...department,
        },
        { score: { $meta: "textScore" } }
      )
        .sort({ score: { $meta: "textScore" } })
        .limit(limit)
        .select(MASTER_FIELDS)
        .lean<CatalogMasterDoc[]>();
      const narrowed = found.filter(
        (master) => keepBrowseName(master.name, scope.departmentId) && matchesTokens(master.name, master.brand, tokens)
      );
      if (narrowed.length > 0) {
        return narrowed;
      }
    } catch {
      // Text index may still be building. Regex below is the fallback.
    }
    const clauses = tokens.map((token) => {
      const pattern = new RegExp(escapeRegex(token), "i");
      return { $or: [{ name: pattern }, { brand: pattern }] };
    });
    const regexHits = await CatalogMaster.find({
      ...visible,
      $and: clauses,
      ...department,
    })
      .limit(limit)
      .select(MASTER_FIELDS)
      .lean<CatalogMasterDoc[]>();
    return regexHits.filter((master) => keepBrowseName(master.name, scope.departmentId));
  }
  const aisleIds =
    scope.departmentId && scope.departmentId !== "all" ? [scope.departmentId] : GROCERY_DEPARTMENTS;
  const scannedParts = await Promise.all(aisleIds.map((departmentId) => findDepartmentMasters(departmentId, visible, limit)));
  const scanned = scannedParts
    .flat()
    .filter(
      (master) =>
        keepBrowseName(master.name, scope.departmentId) &&
        !(scope.departmentId === "dairy-eggs" && DAIRY_FALSE_FRIEND.test(master.name)) &&
        browseDepartment(master.categoryPaths, master.name, master.departmentId) !== "other"
    )
    .sort((left, right) => left.name.localeCompare(right.name) || left.key.localeCompare(right.key));
  if (scope.departmentId && scope.departmentId !== "all") {
    return scanned.filter((master) => browseDepartment(master.categoryPaths, master.name, master.departmentId) === scope.departmentId);
  }
  // Rank staples from the department scan already in memory. A second unindexed
  // regex scan of EVERYDAY_STAPLE_NAME is too expensive on Railway Mongo.
  const keptStaples = interleaveStapleMasters(
    scanned
      .filter((master) => isEverydayStapleMaster(master.name, master.brand, master.departmentId))
      .sort(
        (left, right) =>
          stapleLeadOrder(left.name) - stapleLeadOrder(right.name) ||
          stapleEverydayScore(right.name, right.brand, right.size) - stapleEverydayScore(left.name, left.brand, left.size) ||
          left.name.localeCompare(right.name) ||
          left.key.localeCompare(right.key)
      )
  );
  const stapleKeys = new Set(keptStaples.map((master) => master.key));
  const merged = [...keptStaples, ...scanned.filter((master) => !stapleKeys.has(master.key))];
  return merged.slice(0, Math.max(limit, keptStaples.length));
}

function recordFrom(master: CatalogMasterDoc, offer: CatalogOfferDoc): RawCatalogRecord {
  return {
    masterKey: master.key,
    name: stripPromoTags(master.name) || master.name,
    brand: stripBrandQuotes(master.brand),
    storeName: offer.storeName,
    price: offer.price,
    priceSource: offer.priceSource === "seed" ? "seed" : "live",
    ...(master.upc ? { upc: master.upc } : {}),
    ...(offer.retailerItemId ? { productId: offer.retailerItemId, retailerItemId: offer.retailerItemId } : {}),
    ...(offer.locationId ? { locationId: offer.locationId } : {}),
    ...(offer.zip ? { zip: offer.zip } : {}),
    ...(offer.size || master.size ? { size: offer.size || master.size } : {}),
    ...(master.imageUrls?.length ? { imageUrls: master.imageUrls.slice(0, 2) } : {}),
    departmentId: browseDepartment(master.categoryPaths, master.name, master.departmentId),
    ...(master.subcategory ? { subcategory: master.subcategory } : {}),
    ...(master.categoryPaths?.length ? { categories: master.categoryPaths } : {}),
    ...(offer.onSale ? { onSale: true } : {}),
    availability: offer.availability,
    ...(offer.productUrl ? { productUrl: offer.productUrl } : {}),
  };
}

/** Catalog rows whose stored UPC is one of these codes. */
export async function readRecordsByUpc(upcs: string[]): Promise<RawCatalogRecord[]> {
  if (mongoose.connection.readyState !== 1) return [];
  const codes = [...new Set(upcs.map((upc) => upc.replace(/\D/g, "")).filter((upc) => upc.length >= 8 && upc.length <= 14))].slice(0, 80);
  if (!codes.length) return [];
  const masters = await CatalogMaster.find({ upc: { $in: codes }, status: LIVE_STATUS, outOfScope: IN_SCOPE })
    .limit(80)
    .select(MASTER_FIELDS)
    .lean<CatalogMasterDoc[]>();
  if (!masters.length) return [];
  const offers = await CatalogOffer.find({
    productKey: { $in: masters.map((master) => master.key) },
    status: LIVE_STATUS,
    outOfScope: IN_SCOPE,
  })
    .select(OFFER_FIELDS)
    .lean<CatalogOfferDoc[]>();
  const byKey = new Map(masters.map((master) => [master.key, master]));
  const records: RawCatalogRecord[] = [];
  for (const offer of offers) {
    const master = byKey.get(offer.productKey);
    if (master) records.push(recordFrom(master, offer));
  }
  return records;
}

export async function readStoredRecords(scope: {
  departmentId?: string;
  query?: string;
  zipCode?: string;
  locationId?: string;
  maxScan?: number;
}): Promise<{ records: RawCatalogRecord[]; warnings: string[]; storeNames: string[]; capped: boolean }> {
  if (mongoose.connection.readyState !== 1) {
    return { records: [], warnings: [], storeNames: [], capped: false };
  }
  const masters = await findMasters(scope, scope.maxScan);
  const limit = Math.max(24, Math.min(ingestConfig().browseScan, Math.floor(scope.maxScan ?? ingestConfig().browseScan)));
  let capped = masters.length >= limit;
  if (scope.departmentId === "personal-care" && !scope.query) {
    const health = await CatalogMaster.find({
      status: LIVE_STATUS,
      outOfScope: IN_SCOPE,
      departmentId: { $in: [...FOOD_AISLES] },
      name: MISFILED_GROCERY_NAME,
    })
      .limit(40)
      .select(MASTER_FIELDS)
      .lean<CatalogMasterDoc[]>();
    const seen = new Set(masters.map((master) => master.key));
    for (const master of health) {
      if (seen.has(master.key)) continue;
      if (browseDepartment(master.categoryPaths, master.name, master.departmentId) !== "personal-care") continue;
      masters.push(master);
      seen.add(master.key);
    }
  }
  if (masters.length === 0) {
    return { records: [], warnings: [], storeNames: [], capped };
  }
  await maybeDelayBrowseRead();
  const packed = await offersForMasters(masters, scope);
  return { ...packed, capped };
}

function krogerOfferRank(
  offer: CatalogOfferDoc,
  scope: { zip: string; locationId: string; seedZip: string }
): number {
  if (scope.locationId && offer.locationId === scope.locationId) return 4;
  if (scope.zip && offer.zip === scope.zip) return 3;
  if (scope.seedZip && offer.zip === scope.seedZip) return 2;
  if (
    scope.zip &&
    offer.zip &&
    offer.zip.slice(0, 3) === scope.zip.slice(0, 3)
  ) {
    return 2;
  }
  return 1;
}

/** Prefer exact ZIP/location per product. One local hit must never drop the rest of the page. */
function pickKrogerOffersPerKey(
  offers: CatalogOfferDoc[],
  scope: { zip: string; locationId: string; seedZip: string }
): CatalogOfferDoc[] {
  const byKey = new Map<string, CatalogOfferDoc[]>();
  for (const offer of offers) {
    if (offer.storeName.toLowerCase() !== "kroger") continue;
    const list = byKey.get(offer.productKey) ?? [];
    list.push(offer);
    byKey.set(offer.productKey, list);
  }
  const chosen: CatalogOfferDoc[] = [];
  for (const rows of byKey.values()) {
    let best = 0;
    for (const offer of rows) best = Math.max(best, krogerOfferRank(offer, scope));
    chosen.push(...rows.filter((offer) => krogerOfferRank(offer, scope) === best));
  }
  return chosen;
}

async function offersForMasters(
  masters: CatalogMasterDoc[],
  scope: { zipCode?: string; locationId?: string }
): Promise<{ records: RawCatalogRecord[]; warnings: string[]; storeNames: string[] }> {
  const keys = masters.map((master) => master.key);
  const zip = scope.zipCode?.trim().slice(0, 5) ?? "";
  const locationId = scope.locationId?.trim() ?? "";
  const seedZip = ingestConfig().seedZips[0] ?? "";
  const krogerPlace =
    locationId || zip
      ? {
          $or: [
            ...(locationId ? [{ locationId }] : []),
            ...(zip ? [{ zip }] : []),
            ...(seedZip && zip && zip.slice(0, 3) === seedZip.slice(0, 3) ? [{ zip: seedZip }] : []),
          ],
        }
      : {};
  const [walmartOffers, localKroger] = await Promise.all([
    findOffersForKeys(keys, { storeName: "Walmart" }),
    findOffersForKeys(keys, { storeName: "Kroger", ...krogerPlace }),
  ]);
  const covered = new Set(localKroger.map((offer) => offer.productKey));
  const missing = keys.filter((key) => !covered.has(key));
  const fallbackKroger = missing.length > 0 ? await findOffersForKeys(missing, { storeName: "Kroger" }) : [];
  const krogerOffers = [...localKroger, ...fallbackKroger];
  const krogerPool = pickKrogerOffersPerKey(krogerOffers, { zip, locationId, seedZip });
  const warnings: string[] = [];
  if (krogerOffers.length > 0) {
    const exactHere = krogerPool.some(
      (offer) => (locationId && offer.locationId === locationId) || (zip && offer.zip === zip)
    );
    if (!exactHere) {
      const nearbySeed = Boolean(zip && seedZip && zip.slice(0, 3) === seedZip.slice(0, 3));
      const coveredNearby = Boolean(locationId) || nearbySeed;
      if (!coveredNearby) {
        warnings.push(zip ? "Some Kroger prices aren't ready for your ZIP yet." : "Add a ZIP to see Kroger prices for your stores.");
      } else if (!zip) {
        warnings.push("Add a ZIP to see Kroger prices for your stores.");
      }
    }
  }
  const other = walmartOffers.filter((offer) => offer.storeName.toLowerCase() !== "kroger");
  const chosen = [...other, ...krogerPool];
  const byKey = new Map(masters.map((master) => [master.key, master]));
  const records: RawCatalogRecord[] = [];
  const storeNames = new Set<string>();
  for (const offer of chosen) {
    const master = byKey.get(offer.productKey);
    if (!master) {
      continue;
    }
    records.push(recordFrom(master, offer));
    storeNames.add(offer.storeName);
  }
  return { records, warnings, storeNames: [...storeNames] };
}

/** Test hook. A positive delay stands in for a slow Mongo browse scan. */
let browseReadDelayMs = 0;
export function setBrowseReadDelayForTests(ms: number): void {
  browseReadDelayMs = Math.max(0, ms);
}

async function maybeDelayBrowseRead(): Promise<void> {
  if (browseReadDelayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, browseReadDelayMs));
  }
}

export async function ensureCatalogIndexes(): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  await Promise.all([CatalogMaster.createIndexes(), CatalogOffer.createIndexes()]).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Catalog index ensure failed: ${message}`);
  });
}

/** True when Mongo already has at least one live grocery master. */
export async function catalogHasLiveRows(): Promise<boolean> {
  if (mongoose.connection.readyState !== 1) return false;
  const hit = await CatalogMaster.exists({
    status: LIVE_STATUS,
    outOfScope: IN_SCOPE,
    departmentId: { $in: GROCERY_DEPARTMENTS },
  });
  return Boolean(hit);
}

export async function readBrowseMasters(scope: {
  departmentId?: string;
  query?: string;
  maxScan?: number;
}): Promise<{ masters: CatalogMasterDoc[]; capped: boolean }> {
  if (mongoose.connection.readyState !== 1) {
    return { masters: [], capped: false };
  }
  await maybeDelayBrowseRead();
  const masters = await findMasters(scope, scope.maxScan);
  const limit = Math.max(24, Math.min(ingestConfig().browseScan, Math.floor(scope.maxScan ?? ingestConfig().browseScan)));
  return { masters, capped: masters.length >= limit };
}

export async function keysWithLiveOffers(keys: string[]): Promise<Set<string>> {
  if (mongoose.connection.readyState !== 1 || keys.length === 0) return new Set();
  const found = new Set<string>();
  for (const batch of chunkKeys(keys, 400)) {
    let rows: unknown[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        rows = await CatalogOffer.distinct("productKey", {
          productKey: { $in: batch },
          status: LIVE_STATUS,
          outOfScope: IN_SCOPE,
          storeName: { $in: ["Kroger", "Walmart"] },
        });
        break;
      } catch (error) {
        if (attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 30 * (attempt + 1)));
      }
    }
    for (const key of rows) found.add(String(key));
  }
  return found;
}

function normalizeMasterLookupKeys(keys: string[]): { keys: string[]; upcs: string[] } {
  const keySet = new Set<string>();
  const upcSet = new Set<string>();
  for (const raw of keys) {
    const key = String(raw || "").trim();
    if (!key) continue;
    keySet.add(key);
    const stripped = key.startsWith("upc:") ? key.slice(4) : key;
    if (stripped) keySet.add(stripped);
    const digits = stripped.replace(/\D/g, "");
    if (digits.length >= 8 && digits.length <= 14) {
      upcSet.add(digits);
      const body = digits.replace(/^0+/, "");
      if (body) {
        keySet.add(body);
        upcSet.add(body);
      }
    }
  }
  return { keys: [...keySet], upcs: [...upcSet] };
}

/** Test hook. The next N hydration offer reads return empty so retry can be asserted. */
let emptyOfferReadsForTests = 0;
export function setBrowseOfferReadsEmptyForTests(count: number): void {
  emptyOfferReadsForTests = Math.max(0, Math.floor(count));
}

async function lookupMastersForKeys(keys: string[]): Promise<CatalogMasterDoc[]> {
  const lookup = normalizeMasterLookupKeys(keys);
  if (lookup.keys.length === 0 && lookup.upcs.length === 0) return [];
  const byKey =
    lookup.keys.length > 0
      ? await CatalogMaster.find({ key: { $in: lookup.keys }, status: LIVE_STATUS, outOfScope: IN_SCOPE })
          .select(MASTER_FIELDS)
          .lean<CatalogMasterDoc[]>()
      : [];
  const found = new Set(byKey.map((master) => master.key));
  const missingUpc = lookup.upcs.filter((upc) => !found.has(upc) && !found.has(upc.replace(/^0+/, "")));
  const paddedUpc = missingUpc.flatMap((upc) => [upc, upc.padStart(12, "0"), upc.padStart(13, "0"), upc.padStart(14, "0")]);
  const byUpc =
    paddedUpc.length > 0
      ? await CatalogMaster.find({ upc: { $in: [...new Set(paddedUpc)] }, status: LIVE_STATUS, outOfScope: IN_SCOPE })
          .select(MASTER_FIELDS)
          .lean<CatalogMasterDoc[]>()
      : [];
  return [...byKey, ...byUpc.filter((master) => !found.has(master.key))];
}

async function offersForMastersLoose(masters: CatalogMasterDoc[]): Promise<{ records: RawCatalogRecord[]; warnings: string[]; storeNames: string[] }> {
  if (masters.length === 0) return { records: [], warnings: [], storeNames: [] };
  const offers = await findOffersForKeys(
    masters.map((master) => master.key),
    { storeName: { $in: ["Kroger", "Walmart"] } }
  );
  const byKey = new Map(masters.map((master) => [master.key, master]));
  const records: RawCatalogRecord[] = [];
  const storeNames = new Set<string>();
  for (const offer of offers) {
    const master = byKey.get(offer.productKey);
    if (!master) continue;
    records.push(recordFrom(master, offer));
    storeNames.add(offer.storeName);
  }
  return { records, warnings: [], storeNames: [...storeNames] };
}

export async function readOffersForMasterKeys(
  keys: string[],
  scope: { zipCode?: string; locationId?: string }
): Promise<{ records: RawCatalogRecord[]; warnings: string[]; storeNames: string[]; mastersFound: number }> {
  if (mongoose.connection.readyState !== 1 || keys.length === 0) {
    return { records: [], warnings: [], storeNames: [], mastersFound: 0 };
  }
  if (emptyOfferReadsForTests > 0) {
    emptyOfferReadsForTests -= 1;
    return { records: [], warnings: [], storeNames: [], mastersFound: 0 };
  }
  let masters = await lookupMastersForKeys(keys);
  if (masters.length === 0) {
    await new Promise((resolve) => setTimeout(resolve, 25));
    masters = await lookupMastersForKeys(keys);
  }
  let stored = await offersForMasters(masters, scope);
  if (stored.records.length === 0 && masters.length > 0) {
    stored = await offersForMasters(masters, {});
  }
  if (stored.records.length === 0 && masters.length > 0) {
    stored = await offersForMastersLoose(masters);
  }
  if (stored.records.length > 0 && stored.records.length < masters.length) {
    const covered = new Set(stored.records.map((record) => record.masterKey).filter(Boolean));
    const missing = masters.filter((master) => !covered.has(master.key));
    if (missing.length > 0) {
      const extra = await offersForMastersLoose(missing);
      stored = {
        records: [...stored.records, ...extra.records],
        warnings: [...stored.warnings, ...extra.warnings],
        storeNames: [...new Set([...stored.storeNames, ...extra.storeNames])],
      };
    }
  }
  return { ...stored, mastersFound: masters.length };
}

/** True when Mongo already has a live (not seed) offer for this store. */
export async function catalogHasLiveStore(storeName: string): Promise<boolean> {
  if (mongoose.connection.readyState !== 1) return false;
  const hit = await CatalogOffer.exists({
    storeName: new RegExp(`^${storeName.trim()}$`, "i"),
    status: LIVE_STATUS,
    outOfScope: IN_SCOPE,
    priceSource: { $ne: "seed" },
  });
  return Boolean(hit);
}

export async function readStoredById(id: string): Promise<RawCatalogRecord[]> {
  if (mongoose.connection.readyState !== 1) {
    return [];
  }
  const key = id.startsWith("upc:") ? id.slice(4) : id;
  const master = await CatalogMaster.findOne({ key, status: LIVE_STATUS, outOfScope: IN_SCOPE })
    .select(MASTER_FIELDS)
    .lean<CatalogMasterDoc | null>();
  if (!master) {
    return [];
  }
  const offers = await CatalogOffer.find({ productKey: key, status: LIVE_STATUS, outOfScope: IN_SCOPE })
    .select(OFFER_FIELDS)
    .lean<CatalogOfferDoc[]>();
  return offers.map((offer) => recordFrom(master, offer));
}

export async function storedLineProducts(
  line: string,
  storeName: string,
  locationId?: string
): Promise<CatalogProduct[]> {
  if (mongoose.connection.readyState !== 1) {
    return [];
  }
  const tokens = tokensOf(line);
  if (tokens.length === 0) {
    return [];
  }
  const masters = await findMasters({ query: line });
  const matched = masters.filter((master) => matchesTokens(master.name, master.brand, tokens)).slice(0, 25);
  if (matched.length === 0) {
    return [];
  }
  const offers = await CatalogOffer.find({
    productKey: { $in: matched.map((master) => master.key) },
    storeName,
    status: LIVE_STATUS,
    outOfScope: IN_SCOPE,
    ...(storeName.toLowerCase() === "kroger" && locationId ? { locationId } : {}),
  }).lean<CatalogOfferDoc[]>();
  const byKey = new Map(matched.map((master) => [master.key, master]));
  const products: CatalogProduct[] = [];
  for (const offer of offers) {
    const master = byKey.get(offer.productKey);
    if (!master) {
      continue;
    }
    const unit = parseGroceryUnit(offer.size || master.size);
    products.push({
      name: master.name,
      brand: stripBrandQuotes(master.brand),
      storeName: offer.storeName,
      price: offer.price,
      unit,
      normalizedUnit: unit,
      priceSource: offer.priceSource === "seed" ? "seed" : "live",
      ...(offer.lastSeenAt ? { lastUpdated: offer.lastSeenAt } : {}),
      ...(master.upc ? { upc: master.upc } : {}),
      ...(offer.retailerItemId ? { productId: offer.retailerItemId } : {}),
      ...(offer.locationId ? { locationId: offer.locationId } : {}),
      ...(offer.size || master.size ? { size: offer.size || master.size } : {}),
      ...(master.imageUrls?.length ? { imageUrls: master.imageUrls } : {}),
      ...(master.categoryPaths?.length ? { categories: master.categoryPaths } : {}),
      ...(offer.onSale ? { onSale: true } : {}),
      availability: offer.availability,
    });
  }
  return products;
}
