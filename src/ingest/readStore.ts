import mongoose from "mongoose";
import type { CatalogProduct } from "../optimizeGroceryList";
import { parseGroceryUnit } from "../pricing/parseGroceryUnit";
import type { RawCatalogRecord } from "../catalog/types";
import { escapeRegex } from "../escapeRegex";
import { browseDepartment, DAIRY_FALSE_FRIEND, MISFILED_GROCERY_NAME } from "../catalog/departments";
import { ingestConfig } from "./config";
import { CatalogMaster, CatalogOffer, type CatalogMasterDoc, type CatalogOfferDoc } from "./models";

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

const EVERYDAY_STAPLE_SEARCH = "milk bananas eggs chicken bread cheese butter apples";

/** Shopper browse and search omit Other unless that aisle was asked for. */
function departmentClause(departmentId?: string): Record<string, unknown> {
  if (departmentId && departmentId !== "all") {
    return { departmentId };
  }
  return { departmentId: { $in: GROCERY_DEPARTMENTS } };
}

function chunkKeys(keys: string[], size = 250): string[][] {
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
  const batches = await Promise.all(
    chunkKeys(keys).map((batch) =>
      CatalogOffer.find({
        productKey: { $in: batch },
        status: LIVE_STATUS,
        outOfScope: { $ne: true },
        ...extra,
      })
        .select(OFFER_FIELDS)
        .limit(Math.max(batch.length * 4, 24))
        .lean<CatalogOfferDoc[]>()
    )
  );
  return batches.flat();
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

async function findMasters(scope: { departmentId?: string; query?: string }, maxScan?: number): Promise<CatalogMasterDoc[]> {
  const config = ingestConfig();
  const limit = Math.max(24, Math.min(config.browseScan, Math.floor(maxScan ?? config.browseScan)));
  const tokens = tokensOf(scope.query ?? "");
  const visible = { status: LIVE_STATUS, outOfScope: { $ne: true } };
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
  const scanned = (
    await CatalogMaster.find({ ...department, ...visible })
      .sort({ name: 1, key: 1 })
      .limit(limit)
      .select(MASTER_FIELDS)
      .lean<CatalogMasterDoc[]>()
  ).filter(
    (master) =>
      keepBrowseName(master.name, scope.departmentId) &&
      !(scope.departmentId === "dairy-eggs" && DAIRY_FALSE_FRIEND.test(master.name))
  );
  if (scope.departmentId && scope.departmentId !== "all") {
    return scanned;
  }
  try {
    const staples = await CatalogMaster.find(
      {
        $text: { $search: EVERYDAY_STAPLE_SEARCH },
        ...visible,
        ...department,
      },
      { score: { $meta: "textScore" } }
    )
      .sort({ score: { $meta: "textScore" } })
      .limit(96)
      .select(MASTER_FIELDS)
      .lean<CatalogMasterDoc[]>();
    const keptStaples = staples.filter((master) => keepBrowseName(master.name, scope.departmentId));
    if (keptStaples.length === 0) return scanned;
    const seen = new Set(scanned.map((master) => master.key));
    const merged = [...scanned];
    for (const master of keptStaples) {
      if (seen.has(master.key)) continue;
      merged.push(master);
      seen.add(master.key);
    }
    return merged;
  } catch {
    return scanned;
  }
}

function recordFrom(master: CatalogMasterDoc, offer: CatalogOfferDoc): RawCatalogRecord {
  return {
    name: master.name,
    brand: master.brand,
    storeName: offer.storeName,
    price: offer.price,
    priceSource: offer.priceSource === "seed" ? "seed" : "live",
    ...(master.upc ? { upc: master.upc } : {}),
    ...(offer.retailerItemId ? { productId: offer.retailerItemId, retailerItemId: offer.retailerItemId } : {}),
    ...(offer.locationId ? { locationId: offer.locationId } : {}),
    ...(offer.zip ? { zip: offer.zip } : {}),
    ...(offer.size || master.size ? { size: offer.size || master.size } : {}),
    ...(master.imageUrls?.length ? { imageUrls: master.imageUrls.slice(0, 2) } : {}),
    departmentId: master.departmentId,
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
  const masters = await CatalogMaster.find({ upc: { $in: codes }, status: LIVE_STATUS, outOfScope: { $ne: true } })
    .limit(80)
    .select(MASTER_FIELDS)
    .lean<CatalogMasterDoc[]>();
  if (!masters.length) return [];
  const offers = await CatalogOffer.find({
    productKey: { $in: masters.map((master) => master.key) },
    status: LIVE_STATUS,
    outOfScope: { $ne: true },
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
      outOfScope: { $ne: true },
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
  const keys = masters.map((master) => master.key);
  const zipHint = scope.zipCode?.trim().slice(0, 5) ?? "";
  const locationHint = scope.locationId?.trim() ?? "";
  const seedZip = ingestConfig().seedZips[0] ?? "";
  const krogerPlace =
    locationHint || zipHint
      ? {
          $or: [
            ...(locationHint ? [{ locationId: locationHint }] : []),
            ...(zipHint ? [{ zip: zipHint }] : []),
            ...(seedZip && zipHint && zipHint.slice(0, 3) === seedZip.slice(0, 3) ? [{ zip: seedZip }] : []),
          ],
        }
      : {};
  const [walmartOffers, krogerOffers] = await Promise.all([
    findOffersForKeys(keys, { storeName: "Walmart" }),
    findOffersForKeys(keys, { storeName: "Kroger", ...krogerPlace }),
  ]);
  let offers = [...walmartOffers, ...krogerOffers];
  if (krogerOffers.length === 0) {
    const fallbackKroger = await findOffersForKeys(keys, { storeName: "Kroger" });
    offers = [...walmartOffers, ...fallbackKroger];
  }
  const zip = scope.zipCode?.trim().slice(0, 5) ?? "";
  const locationId = scope.locationId?.trim() ?? "";
  const kroger = offers.filter((offer) => offer.storeName.toLowerCase() === "kroger");
  const krogerHere = kroger.filter(
    (offer) => (locationId && offer.locationId === locationId) || (zip && offer.zip === zip)
  );
  let krogerPool = krogerHere;
  const warnings: string[] = [];
  if (kroger.length > 0 && krogerHere.length === 0) {
    const seedZip = ingestConfig().seedZips[0] ?? "";
    const nearbySeed = Boolean(zip && seedZip && zip.slice(0, 3) === seedZip.slice(0, 3));
    krogerPool = seedZip ? kroger.filter((offer) => offer.zip === seedZip) : kroger;
    if (krogerPool.length === 0 && locationId) {
      krogerPool = kroger.filter((offer) => offer.locationId === locationId);
    }
    if (krogerPool.length === 0) {
      krogerPool = kroger.filter((offer) => offer.locationId === kroger[0]?.locationId);
    }
    const coveredNearby = Boolean(locationId) || nearbySeed;
    if (!coveredNearby) {
      warnings.push(zip ? "Some Kroger prices aren't ready for your ZIP yet." : "Add a ZIP to see Kroger prices for your stores.");
    } else if (!zip) {
      warnings.push("Add a ZIP to see Kroger prices for your stores.");
    }
  }
  const other = offers.filter((offer) => offer.storeName.toLowerCase() !== "kroger");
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
  return { records, warnings, storeNames: [...storeNames], capped };
}

/** True when Mongo already has a live (not seed) offer for this store. */
export async function catalogHasLiveStore(storeName: string): Promise<boolean> {
  if (mongoose.connection.readyState !== 1) return false;
  const hit = await CatalogOffer.exists({
    storeName: new RegExp(`^${storeName.trim()}$`, "i"),
    status: LIVE_STATUS,
    outOfScope: { $ne: true },
    priceSource: { $ne: "seed" },
  });
  return Boolean(hit);
}

export async function readStoredById(id: string): Promise<RawCatalogRecord[]> {
  if (mongoose.connection.readyState !== 1) {
    return [];
  }
  const key = id.startsWith("upc:") ? id.slice(4) : id;
  const master = await CatalogMaster.findOne({ key, status: LIVE_STATUS, outOfScope: { $ne: true } })
    .select(MASTER_FIELDS)
    .lean<CatalogMasterDoc | null>();
  if (!master) {
    return [];
  }
  const offers = await CatalogOffer.find({ productKey: key, status: LIVE_STATUS, outOfScope: { $ne: true } })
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
    outOfScope: { $ne: true },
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
      brand: master.brand,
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
