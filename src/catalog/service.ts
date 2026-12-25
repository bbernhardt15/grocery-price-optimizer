import mongoose from "mongoose";
import { demoBrowseProducts, demoRecords } from "./demoCatalog";
import { catalogCoverage, type CoverageFlags } from "./coverage";
import { broadenQuery, collapseNearDuplicateProducts, facetsFor, filterProducts, paginateProducts, sortProducts } from "./browse";
import { familyFromQuery, preferRealImages, productMatchesFamily } from "./stapleFamilies";
import { rankSearchResults } from "../shopper/searchRank";
import { groupOffersByUpc, krogerLookupCodes, upcForStorage, walmartLookupCodes } from "./normalize";
import { fetchKrogerDepartment, fetchKrogerSearch } from "./providers/krogerBrowse";
import { fetchWalmartDepartment, fetchWalmartSearch } from "./providers/walmartBrowse";
import { annotateBrowseProduct, diversifyFamilies, groupBrowseFamilies, preferPackFromQuery, type BrowseTile } from "./family";
import { gapsForProduct } from "./substitutes";
import type { BrowseProduct, BrowseSort, CatalogGap, RawCatalogRecord, SizeClass, StoreCoverage } from "./types";
import { CatalogCache } from "../models/CatalogCache";
import { krogerService } from "../krogerService";
import { withDeadline } from "../withDeadline";
import { upsertLiveProducts } from "../priceCache";
import { krogerApiConfigured } from "../pricing/krogerProvider";
import { partnerProvidersFromEnv, partnerStoreNamesFromEnv } from "../pricing/partnerProviders";
import { parseGroceryUnit } from "../pricing/parseGroceryUnit";
import { targetPricingProvider } from "../pricing/targetProvider";
import { walmartPricingProvider } from "../pricing/walmartProvider";
import { rawFromCatalogProduct } from "./providers/fromCatalogProduct";
import { fetchWeeklyAdRecords } from "./providers/flippBrowse";
import {
  flippConfigured,
  flippConsumerEnabled,
  listWeeklyAdBanners,
  type WeeklyAdBannerHit,
} from "../pricing/flipp/client";
import type { CatalogProduct } from "../optimizeGroceryList";
import { searchTermsFor } from "./searchTerms";
import { spokenTranscriptAliases } from "../productSearchQuery";
import { ingestConfig } from "../ingest/config";
import { noteCatalogDemand } from "../ingest/demand";
import {
  catalogHasLiveRows,
  catalogHasLiveStore,
  keysWithLiveOffers,
  readBrowseMasters,
  readOffersForMasterKeys,
  readRecordsByUpc,
  readStoredById,
  readStoredRecords,
} from "../ingest/readStore";
import { browseDepartment } from "./departments";
import { stripPromoTags } from "./groceryScope";
import type { CatalogMasterDoc } from "../ingest/models";
import { readKrogerStore } from "../krogerLocationCache";
import { upsertCatalogRecords } from "../ingest/upsert";
import { isReleaseStore, restrictReleaseBanners, restrictReleaseCoverage, restrictReleaseProduct, restrictReleaseTile } from "./releaseStores";

const GAP_STORES = ["Kroger", "Walmart"];
const memoryCache = new Map<string, { expiresAt: number; products: BrowseProduct[]; warnings: string[] }>();

export type BrowseQuery = {
  query?: string;
  departmentId?: string;
  subcategory?: string;
  store?: string;
  brand?: string;
  onSale?: boolean;
  storeBrand?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sizeClass?: SizeClass;
  sort?: BrowseSort;
  limit?: number;
  cursor?: string;
  zipCode?: string;
};

export type BrowsePage = {
  items: Array<BrowseTile & { gaps: CatalogGap[] }>;
  total: number;
  nextCursor: string | null;
  facets: ReturnType<typeof facetsFor>;
  coverage: StoreCoverage[];
  /** Configured banners whose circular Flipp returned for this ZIP. */
  weeklyAdBanners?: WeeklyAdBannerHit[];
  warnings: string[];
  cached: boolean;
  catalogSource: "demo" | "mixed" | "live" | "database";
  /** True when the number is a page or a scan cap, not the aisle size. */
  partial?: boolean;
};

function ttlMs(envName: string, fallbackMinutes: number): number {
  const raw = Number(process.env[envName]);
  if (Number.isFinite(raw) && raw >= 5 && raw <= 7 * 24 * 60) {
    return raw * 60 * 1000;
  }
  return fallbackMinutes * 60 * 1000;
}

function flippEnabled(): boolean {
  return flippConfigured();
}

export function coverageFlags(): CoverageFlags {
  return {
    kroger: krogerApiConfigured(),
    walmart: walmartPricingProvider.isConfigured(),
    targetPartner: targetPricingProvider.isConfigured(),
    flipp: flippEnabled(),
    partnerStores: partnerStoreNamesFromEnv(),
  };
}

function providerSignature(): string {
  const flags = coverageFlags();
  return [
    flags.kroger ? "k" : "",
    flags.walmart ? "w" : "",
    flags.targetPartner ? "t" : "",
    flags.flipp ? "f" : "",
    ...flags.partnerStores.map((store) => store.toLowerCase()),
  ].join("|");
}

function liveConfigured(): boolean {
  const flags = coverageFlags();
  return flags.kroger || flags.walmart || flags.targetPartner || flags.partnerStores.length > 0;
}

function scopeNeedsFeed(scope: { departmentId?: string; query?: string }): boolean {
  return Boolean(scope.departmentId) || Boolean(scope.query && scope.query.trim().length >= 2);
}

function catalogSourceOf(products: BrowseProduct[]): "demo" | "mixed" | "live" {
  let live = false;
  let seed = false;
  for (const product of products) {
    for (const offer of product.offers) {
      if (offer.priceSource === "seed") {
        seed = true;
      } else {
        live = true;
      }
    }
  }
  if (live && seed) return "mixed";
  if (live) return "live";
  return "demo";
}

function queryTokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1);
}

/** Test hook. A positive delay stands in for a slow live department feed. */
let departmentFeedDelayMs = 0;
export function setDepartmentFeedDelayForTests(ms: number): void {
  departmentFeedDelayMs = Math.max(0, ms);
}

/** Test hook. Pauses every browse so a burst cannot hide a stuck loop. */
let browsePauseMs = 0;
export function setBrowsePauseForTests(ms: number): void {
  browsePauseMs = Math.max(0, ms);
}

function demoRecordsFor(scope: { departmentId?: string; query?: string }): RawCatalogRecord[] {
  const tokens = queryTokens(scope.query ?? "");
  const family = familyFromQuery(scope.query ?? "");
  return demoRecords().filter((record) => {
    if (scope.departmentId && record.departmentId !== scope.departmentId) {
      return false;
    }
    if (tokens.length === 0) {
      return !scope.query;
    }
    if (family) return productMatchesFamily(record, family);
    const text = `${record.name} ${record.brand}`.toLowerCase();
    return tokens.every((token) => text.includes(token));
  });
}

async function krogerLocation(zipCode?: string, allowLive = true): Promise<string | undefined> {
  if (!zipCode) {
    return undefined;
  }
  const cached = await readKrogerStore(zipCode);
  if (cached) {
    return cached;
  }
  if (!allowLive || !krogerApiConfigured()) {
    return undefined;
  }
  try {
    return await krogerService.getClosestStoreLocation(zipCode);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Kroger location lookup failed during browse: ${message}`);
    return undefined;
  }
}

async function persistLive(records: RawCatalogRecord[]): Promise<void> {
  if (mongoose.connection.readyState !== 1) {
    return;
  }
  const products: CatalogProduct[] = [];
  for (const record of records) {
    if (record.priceSource !== "live") {
      continue;
    }
    const unit = parseGroceryUnit(record.size);
    products.push({
      name: record.name,
      brand: record.brand || record.storeName,
      storeName: record.storeName,
      price: record.price,
      unit,
      normalizedUnit: unit,
      ...(record.size ? { size: record.size } : {}),
      ...(record.upc ? { upc: record.upc } : {}),
      ...(record.productId ? { productId: record.productId } : {}),
      ...(record.locationId ? { locationId: record.locationId } : {}),
      priceSource: "live",
    });
  }
  if (products.length === 0) {
    return;
  }
  try {
    await upsertLiveProducts(products);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Browse catalog cache upsert failed: ${message}`);
  }
}

async function searchFeed(
  query: string,
  zipCode: string | undefined,
  locationId: string | undefined,
  warnings: string[]
): Promise<RawCatalogRecord[]> {
  const records: RawCatalogRecord[] = [];
  const liveSearch: Array<Promise<RawCatalogRecord[]>> = [];
  if (walmartPricingProvider.isConfigured()) {
    liveSearch.push(
      fetchWalmartSearch(query, zipCode).catch((error) => {
        warnings.push(`Walmart browse search failed: ${error instanceof Error ? error.message : String(error)}`);
        return [];
      })
    );
  }
  if (krogerApiConfigured()) {
    liveSearch.push(
      fetchKrogerSearch(query, locationId).catch((error) => {
        warnings.push(`Kroger browse search failed: ${error instanceof Error ? error.message : String(error)}`);
        return [];
      })
    );
  }
  for (const batch of await Promise.all(liveSearch)) records.push(...batch);
  if (targetPricingProvider.isConfigured()) {
    try {
      const products = await targetPricingProvider.searchProducts(query, { zipCode });
      for (const product of products) {
        const raw = rawFromCatalogProduct(product, "partner_feed");
        if (raw) records.push(raw);
      }
    } catch (error) {
      warnings.push(`Target partner search failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  for (const provider of partnerProvidersFromEnv()) {
    try {
      const products = await provider.searchProducts(query, { zipCode });
      for (const product of products) {
        const raw = rawFromCatalogProduct({ ...product, storeName: provider.storeName }, "partner_feed");
        if (raw) records.push(raw);
      }
    } catch (error) {
      warnings.push(
        `${provider.storeName} partner search failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
  return records;
}

async function departmentFeed(
  departmentId: string,
  zipCode: string | undefined,
  locationId: string | undefined,
  warnings: string[]
): Promise<RawCatalogRecord[]> {
  const records: RawCatalogRecord[] = [];
  const firstWave: Array<Promise<RawCatalogRecord[]>> = [];
  if (walmartPricingProvider.isConfigured()) {
    firstWave.push(
      fetchWalmartDepartment(departmentId, zipCode).catch((error) => {
        warnings.push(`Walmart category browse failed: ${error instanceof Error ? error.message : String(error)}`);
        return [];
      })
    );
  }
  if (krogerApiConfigured()) {
    firstWave.push(
      fetchKrogerDepartment(departmentId, locationId).catch((error) => {
        warnings.push(`Kroger department search failed: ${error instanceof Error ? error.message : String(error)}`);
        return [];
      })
    );
  }
  for (const batch of await Promise.all(firstWave)) records.push(...batch);
  const terms = searchTermsFor(departmentId);
  if (targetPricingProvider.isConfigured()) {
    for (const term of terms) {
      try {
        const products = await targetPricingProvider.searchProducts(term, { zipCode });
        for (const product of products) {
          const raw = rawFromCatalogProduct(product, "partner_feed");
          if (raw) records.push(raw);
        }
      } catch (error) {
        warnings.push(`Target partner search failed: ${error instanceof Error ? error.message : String(error)}`);
        break;
      }
    }
  }
  for (const provider of partnerProvidersFromEnv()) {
    for (const term of terms.slice(0, 1)) {
      try {
        const products = await provider.searchProducts(term, { zipCode });
        for (const product of products) {
          const raw = rawFromCatalogProduct({ ...product, storeName: provider.storeName }, "partner_feed");
          if (raw) records.push(raw);
        }
      } catch (error) {
        warnings.push(
          `${provider.storeName} partner search failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  }
  return records;
}

async function readCache(cacheKey: string): Promise<{ products: BrowseProduct[]; warnings: string[] } | null> {
  const memory = memoryCache.get(cacheKey);
  if (memory && memory.expiresAt > Date.now()) {
    return { products: memory.products, warnings: memory.warnings };
  }
  if (mongoose.connection.readyState !== 1) {
    return null;
  }
  const doc = await CatalogCache.findOne({ cacheKey, expiresAt: { $gt: new Date() } })
    .select("products warnings")
    .lean<{
    products?: BrowseProduct[];
    warnings?: string[];
  } | null>();
  if (!doc || !Array.isArray(doc.products)) {
    return null;
  }
  memoryCache.set(cacheKey, {
    expiresAt: Date.now() + 60_000,
    products: doc.products,
    warnings: doc.warnings ?? [],
  });
  return { products: doc.products, warnings: doc.warnings ?? [] };
}

async function writeCache(
  cacheKey: string,
  products: BrowseProduct[],
  warnings: string[],
  ttl: number
): Promise<void> {
  memoryCache.set(cacheKey, { expiresAt: Date.now() + ttl, products, warnings });
  if (mongoose.connection.readyState !== 1) {
    return;
  }
  const expiresAt = new Date(Date.now() + ttl);
  await CatalogCache.findOneAndUpdate(
    { cacheKey },
    { $set: { products, warnings, expiresAt } },
    { upsert: true }
  ).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Catalog cache write failed: ${message}`);
  });
}

/** A cold aisle must not wait on every live search. Late prices fill the cache for the next open. */
async function firstPageFeed(work: Promise<RawCatalogRecord[]>, warnings: string[]): Promise<RawCatalogRecord[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), 3500);
  });
  const live = await Promise.race([work, timeout]);
  if (timer) clearTimeout(timer);
  if (live) return live;
  warnings.push("Showing the first items. Newer store prices are still loading.");
  void work.then(async (records) => {
    if (records.length) await persistLive(records);
  }).catch(() => undefined);
  return [];
}

const SCOPE_FRESH_MS = 5 * 60_000;
const SCOPE_STALE_MS = 20 * 60_000;
type ScopeResult = { products: BrowseProduct[]; warnings: string[]; cached: boolean; fromDatabase: boolean; capped?: boolean };
const scopeCache = new Map<string, { freshUntil: number; staleUntil: number; value: ScopeResult; inflight?: Promise<ScopeResult> }>();

function keepDatabaseScope(previous: ScopeResult | undefined, next: ScopeResult): ScopeResult {
  if (previous?.fromDatabase && previous.products.length > 0 && !next.fromDatabase) {
    return previous;
  }
  if (previous?.fromDatabase && previous.products.length > 0 && next.fromDatabase && next.products.length === 0) {
    return previous;
  }
  return next;
}

function scopeCacheKey(
  scope: { departmentId?: string; query?: string; maxScan?: number },
  zipCode?: string
): string {
  return [zipCode ?? "none", scope.departmentId ?? "all", (scope.query ?? "").trim().toLowerCase()].join("|");
}

async function loadScope(
  scope: { departmentId?: string; query?: string; maxScan?: number },
  zipCode?: string
): Promise<ScopeResult> {
  const key = scopeCacheKey(scope, zipCode);
  const hit = scopeCache.get(key);
  const now = Date.now();
  if (hit && hit.freshUntil > now) {
    return { ...hit.value, cached: true };
  }
  if (hit && hit.staleUntil > now) {
    if (!hit.inflight) {
      hit.inflight = loadScopeUncached(scope, zipCode)
        .then((value) => {
          const next = keepDatabaseScope(hit.value, value);
          scopeCache.set(key, {
            freshUntil: Date.now() + SCOPE_FRESH_MS,
            staleUntil: Date.now() + SCOPE_STALE_MS,
            value: next,
          });
          return next;
        })
        .catch(() => hit.value)
        .finally(() => {
          const current = scopeCache.get(key);
          if (current) current.inflight = undefined;
        });
    }
    return { ...hit.value, cached: true };
  }
  if (hit?.inflight) {
    const value = await hit.inflight;
    return { ...value, cached: true };
  }
  const pending = loadScopeUncached(scope, zipCode);
  scopeCache.set(key, {
    freshUntil: 0,
    staleUntil: 0,
    value: hit?.value ?? { products: [], warnings: [], cached: false, fromDatabase: false },
    inflight: pending,
  });
  const value = await pending;
  const previous = scopeCache.get(key)?.value;
  const next = keepDatabaseScope(previous, value);
  scopeCache.set(key, {
    freshUntil: Date.now() + SCOPE_FRESH_MS,
    staleUntil: Date.now() + SCOPE_STALE_MS,
    value: next,
  });
  if (scopeCache.size > 80) {
    const oldest = scopeCache.keys().next().value;
    if (oldest) scopeCache.delete(oldest);
  }
  return value;
}

async function loadScopeUncached(
  scope: { departmentId?: string; query?: string; maxScan?: number },
  zipCode?: string
): Promise<ScopeResult> {
  const query = scope.query?.trim();
  const departmentId = scope.departmentId?.trim();
  if (query && query.length >= 2) {
    await noteCatalogDemand({ kind: "search", lines: [query] });
  }
  const demo = demoRecordsFor({
    ...(departmentId ? { departmentId } : {}),
    ...(query ? { query } : {}),
  });

  if (ingestConfig().dbFirst && mongoose.connection.readyState === 1) {
    // Warm database browse uses the cached Kroger location only. A live
    // location lookup is what stretched Meat & Seafood into several seconds.
    const locationId = await krogerLocation(zipCode, false);
    const stored = await readStoredRecords({
      ...(departmentId ? { departmentId } : {}),
      ...(query ? { query } : {}),
      ...(zipCode ? { zipCode } : {}),
      ...(locationId ? { locationId } : {}),
      ...(scope.maxScan ? { maxScan: scope.maxScan } : {}),
    });
    if (stored.records.length > 0) {
      const stores = new Set(stored.storeNames.map((store) => store.toLowerCase()));
      const [walmartLive, krogerLive] = await Promise.all([
        stores.has("walmart") ? Promise.resolve(true) : catalogHasLiveStore("Walmart"),
        stores.has("kroger") ? Promise.resolve(true) : catalogHasLiveStore("Kroger"),
      ]);
      if (walmartLive) stores.add("walmart");
      if (krogerLive) stores.add("kroger");
      const supplement = demo.filter((record) => !stores.has(record.storeName.toLowerCase()));
      const warnings = [...stored.warnings];
      return {
        products: groupOffersByUpc([...supplement, ...stored.records]),
        warnings,
        cached: true,
        fromDatabase: true,
        capped: stored.capped,
      };
    }
    if (await catalogHasLiveRows()) {
      return {
        products: [],
        warnings: stored.warnings,
        cached: false,
        fromDatabase: true,
        capped: stored.capped,
      };
    }
  }

  const wantsLive = liveConfigured() && scopeNeedsFeed({ departmentId, query });
  const wantsWeekly = flippEnabled() && scopeNeedsFeed({ departmentId, query });
  if (!wantsLive && !wantsWeekly && departmentFeedDelayMs === 0) {
    return { products: groupOffersByUpc(demo), warnings: [], cached: false, fromDatabase: false };
  }

  const cacheKey = [
    "browse",
    providerSignature(),
    zipCode ?? "none",
    departmentId ?? "all",
    query ? query.toLowerCase() : "",
  ].join(":");
  const cached = await readCache(cacheKey);
  if (cached) {
    return { products: cached.products, warnings: cached.warnings, cached: true, fromDatabase: false };
  }

  const warnings: string[] = [];
  const warm = !query && departmentId ? groupOffersByUpc(demo) : [];
  if ((wantsLive || departmentFeedDelayMs > 0) && warm.length >= 12) {
    warnings.push("Showing the saved aisle page. Newer store prices are still loading.");
    const refreshKey = cacheKey;
    void (async () => {
      if (departmentFeedDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, departmentFeedDelayMs));
      const locationId = await krogerLocation(zipCode);
      const live = wantsLive
        ? await firstPageFeed(departmentFeed(departmentId ?? "", zipCode, locationId, warnings), warnings)
        : [];
      if (!live.length && departmentFeedDelayMs === 0) return;
      const refreshed = groupOffersByUpc([...demo, ...live]);
      if (refreshed.length) await writeCache(refreshKey, refreshed, warnings, ttlMs("CATALOG_DEPT_TTL_MINUTES", 10));
    })().catch(() => undefined);
    return { products: warm, warnings, cached: true, fromDatabase: false };
  }
  const locationId = await krogerLocation(zipCode);
  const live = wantsLive
    ? await firstPageFeed(
        query
          ? searchFeed(query, zipCode, locationId, warnings)
          : departmentFeed(departmentId ?? "", zipCode, locationId, warnings),
        warnings
      )
    : [];
  const weekly = wantsWeekly
    ? await fetchWeeklyAdRecords({
        ...(zipCode ? { zipCode } : {}),
        ...(query ? { query } : {}),
        ...(departmentId ? { departmentId } : {}),
        warnings,
      })
    : [];
  const products = groupOffersByUpc([...demo, ...live, ...weekly]);
  const ttl = query ? ttlMs("CATALOG_SEARCH_TTL_MINUTES", 60) : ttlMs("CATALOG_DEPT_TTL_MINUTES", 360);
  const liveTimedOut = warnings.some((warning) => /still loading/i.test(warning));
  if (!liveTimedOut) await writeCache(cacheKey, products, warnings, ttl);
  await persistLive(live);
  if (ingestConfig().dbFirst && live.length > 0) {
    await upsertCatalogRecords(live).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`Catalog write-back failed: ${message}`);
    });
  }
  return { products, warnings, cached: false, fromDatabase: false };
}

function upcNeedles(upcs: string[]): string[] {
  const codes = new Set<string>();
  for (const upc of upcs) {
    const stored = upcForStorage(upc);
    if (stored) codes.add(stored);
    const digits = upc.replace(/\D/g, "");
    if (digits) codes.add(digits);
    for (const code of krogerLookupCodes(upc)) codes.add(code);
    for (const code of walmartLookupCodes(upc)) codes.add(code);
  }
  return [...codes];
}

export async function loadKnownProducts(hints?: { queries?: string[]; upcs?: string[]; ids?: string[] }): Promise<BrowseProduct[]> {
  const byId = new Map<string, BrowseProduct>();
  for (const product of demoBrowseProducts()) {
    byId.set(product.id, product);
  }
  if (hints?.upcs?.length && mongoose.connection.readyState === 1) {
    const stored = await readRecordsByUpc(upcNeedles(hints.upcs));
    for (const product of groupOffersByUpc(stored)) {
      byId.set(product.id, product);
    }
  }
  if (ingestConfig().dbFirst && mongoose.connection.readyState === 1) {
    const queries = (hints?.queries ?? []).map((query) => query.trim()).filter((query) => query.length > 1);
    const scopes = queries.length > 0 ? queries.map((query) => ({ query })) : [{}];
    for (const scope of scopes) {
      const stored = await readStoredRecords(scope);
      for (const product of groupOffersByUpc(stored.records)) {
        byId.set(product.id, product);
      }
    }
  }
  for (const entry of memoryCache.values()) {
    if (entry.expiresAt <= Date.now()) {
      continue;
    }
    for (const product of entry.products) {
      byId.set(product.id, product);
    }
  }
  if (mongoose.connection.readyState === 1) {
    await addCachedProducts(byId, hints);
  }
  return [...byId.values()];
}

function cacheHintNeedles(hints?: { queries?: string[]; upcs?: string[]; ids?: string[] }): {
  queries: string[];
  upcs: string[];
  ids: string[];
} {
  return {
    queries: (hints?.queries ?? []).map((query) => query.trim().toLowerCase()).filter((query) => query.length > 1),
    upcs: (hints?.upcs ?? []).map((upc) => upc.replace(/\D/g, "")).filter((upc) => upc.length >= 8),
    ids: (hints?.ids ?? []).map((id) => id.trim()).filter(Boolean),
  };
}

function productMatchesCacheHints(
  product: BrowseProduct,
  needles: { queries: string[]; upcs: string[]; ids: string[] }
): boolean {
  if (needles.ids.length === 0 && needles.queries.length === 0 && needles.upcs.length === 0) {
    return true;
  }
  if (product.id && needles.ids.includes(product.id)) {
    return true;
  }
  const upc = (product.upc ?? "").replace(/\D/g, "");
  if (upc && needles.upcs.some((code) => upc === code || upc.endsWith(code) || code.endsWith(upc))) {
    return true;
  }
  if (needles.queries.length === 0) {
    return needles.ids.length === 0 && needles.upcs.length === 0;
  }
  const haystack = `${product.name} ${product.brand}`.toLowerCase();
  return needles.queries.some((query) => query.split(/[^a-z0-9]+/).filter((token) => token.length > 1).every((token) => haystack.includes(token)));
}

/** Walk every unexpired cache doc. A hard limit dropped products that lived only in later docs. */
async function addCachedProducts(
  byId: Map<string, BrowseProduct>,
  hints?: { queries?: string[]; upcs?: string[]; ids?: string[] }
): Promise<void> {
  const needles = cacheHintNeedles(hints);
  const targeted = needles.ids.length > 0 || needles.queries.length > 0 || needles.upcs.length > 0;
  const cursor = CatalogCache.find({ expiresAt: { $gt: new Date() } })
    .select("products")
    .lean()
    .cursor();
  for await (const doc of cursor) {
    const products = (doc as { products?: BrowseProduct[] }).products;
    if (!Array.isArray(products)) {
      continue;
    }
    for (const product of products) {
      if (!product?.id) {
        continue;
      }
      if (targeted && !productMatchesCacheHints(product, needles)) {
        continue;
      }
      byId.set(product.id, product);
    }
  }
}

type MasterScope = {
  masters: CatalogMasterDoc[];
  warnings: string[];
  cached: boolean;
  fromDatabase: boolean;
  capped?: boolean;
  liveCatalog: boolean;
  offered?: Set<string>;
};
const masterScopeCache = new Map<string, { freshUntil: number; staleUntil: number; value: MasterScope; inflight?: Promise<MasterScope> }>();
const rankedScopeCache = new Map<string, { expiresAt: number; sorted: BrowseTile[]; facets: ReturnType<typeof facetsFor>; total: number }>();

function stubProduct(master: CatalogMasterDoc): BrowseProduct {
  const offer = {
    storeName: "Kroger",
    price: 1,
    onSale: false,
    availability: "unknown" as const,
    priceSource: "live" as const,
  };
  const departmentId = browseDepartment(master.categoryPaths, master.name, master.departmentId);
  return {
    id: master.key,
    masterKey: master.key,
    ...(master.upc ? { upc: master.upc } : {}),
    name: stripPromoTags(master.name) || master.name,
    brand: stripPromoTags(master.brand.trim()) || master.brand,
    imageUrls: [],
    departmentId,
    departmentName: departmentId,
    ...(master.subcategory ? { subcategory: master.subcategory } : {}),
    storeBrand: false,
    offers: [offer],
    bestOffer: offer,
  };
}

async function loadMasterScope(
  scope: { departmentId?: string; query?: string; maxScan?: number },
  zipCode?: string
): Promise<MasterScope> {
  const key = scopeCacheKey(scope, zipCode);
  const hit = masterScopeCache.get(key);
  const now = Date.now();
  if (hit && hit.freshUntil > now) return { ...hit.value, cached: true };
  if (hit && hit.staleUntil > now) {
    if (!hit.inflight) {
      hit.inflight = loadMasterScopeUncached(scope, zipCode)
        .then((value) => {
          const next = hit.value.masters.length > 0 && value.masters.length === 0 ? hit.value : value;
          masterScopeCache.set(key, {
            freshUntil: Date.now() + SCOPE_FRESH_MS,
            staleUntil: Date.now() + SCOPE_STALE_MS,
            value: next,
          });
          return next;
        })
        .catch(() => hit.value)
        .finally(() => {
          const current = masterScopeCache.get(key);
          if (current) current.inflight = undefined;
        });
    }
    return { ...hit.value, cached: true };
  }
  if (hit?.inflight) return { ...(await hit.inflight), cached: true };
  const pending = loadMasterScopeUncached(scope, zipCode);
  masterScopeCache.set(key, {
    freshUntil: 0,
    staleUntil: 0,
    value: hit?.value ?? { masters: [], warnings: [], cached: false, fromDatabase: true, liveCatalog: false },
    inflight: pending,
  });
  const value = await pending;
  masterScopeCache.set(key, {
    freshUntil: Date.now() + SCOPE_FRESH_MS,
    staleUntil: Date.now() + SCOPE_STALE_MS,
    value,
  });
  if (masterScopeCache.size > 80) {
    const oldest = masterScopeCache.keys().next().value;
    if (oldest) masterScopeCache.delete(oldest);
  }
  return value;
}

async function loadMasterScopeUncached(
  scope: { departmentId?: string; query?: string; maxScan?: number },
  zipCode?: string
): Promise<MasterScope> {
  const query = scope.query?.trim();
  const departmentId = scope.departmentId?.trim();
  if (query && query.length >= 2) {
    await noteCatalogDemand({ kind: "search", lines: [query] });
  }
  const loaded = await readBrowseMasters({
    ...(departmentId ? { departmentId } : {}),
    ...(query ? { query } : {}),
    maxScan: scope.maxScan ?? ingestConfig().browseScan,
  });
  const liveCatalog = loaded.masters.length > 0 || (await catalogHasLiveRows());
  return {
    masters: loaded.masters,
    warnings: [],
    cached: false,
    fromDatabase: true,
    capped: loaded.capped,
    liveCatalog,
  };
}

function catalogKeyAliases(value: string | undefined): string[] {
  const key = String(value || "").trim();
  if (!key) return [];
  const aliases = new Set<string>([key]);
  const stripped = key.startsWith("upc:") ? key.slice(4) : key;
  if (stripped) {
    aliases.add(stripped);
    aliases.add(`upc:${stripped.replace(/^0+/, "") || stripped}`);
  }
  const digits = stripped.replace(/\D/g, "");
  if (digits.length >= 4 && digits.length <= 14) {
    aliases.add(digits);
    aliases.add(`upc:${digits}`);
    const body = digits.replace(/^0+/, "");
    if (body) {
      aliases.add(body);
      aliases.add(`upc:${body}`);
    }
  }
  return [...aliases];
}

function browseTileKeys(item: BrowseTile): string[] {
  return [
    ...new Set(
      [
        item.masterKey,
        item.id,
        item.upc,
        item.defaultVariantId,
        ...item.variants.flatMap((variant) => [variant.id, variant.masterKey, variant.upc]),
      ]
        .flatMap((value) => catalogKeyAliases(value))
        .filter(Boolean)
    ),
  ];
}

function indexHydratedTiles(hydrated: BrowseTile[]): Map<string, BrowseTile> {
  const byKey = new Map<string, BrowseTile>();
  const remember = (value: string | undefined, tile: BrowseTile) => {
    for (const alias of catalogKeyAliases(value)) {
      if (!byKey.has(alias)) byKey.set(alias, tile);
    }
  };
  for (const tile of hydrated) {
    remember(tile.masterKey, tile);
    remember(tile.id, tile);
    remember(tile.upc, tile);
    for (const variant of tile.variants) {
      remember(variant.masterKey, tile);
      remember(variant.id, tile);
      remember(variant.upc, tile);
    }
  }
  return byKey;
}

function findHydratedTile(item: BrowseTile, byKey: Map<string, BrowseTile>): BrowseTile | undefined {
  for (const key of browseTileKeys(item)) {
    const hit = byKey.get(key);
    if (hit) return hit;
  }
  return undefined;
}

/** Test hook. When true, hydrated rows lose masterKey so the drop fallback has to rematch. */
let scrambleHydrationKeysForTests = false;
export function setBrowseHydrationScrambleForTests(enabled: boolean): void {
  scrambleHydrationKeysForTests = enabled;
}

/** Test hook. Names matching this pattern are treated as restrictReleaseTile drops. */
let dropReleaseNameForTests: RegExp | null = null;
export function setBrowseHydrationDropReleaseNameForTests(pattern: RegExp | null): void {
  dropReleaseNameForTests = pattern;
}

function droppedByReleaseHook(tile: BrowseTile): boolean {
  if (!dropReleaseNameForTests) return false;
  return dropReleaseNameForTests.test(`${tile.catalogName ?? ""} ${tile.name}`);
}

function sliceLookupKeys(slice: BrowseTile[]): string[] {
  return [
    ...new Set(
      slice.flatMap((item) => [
        item.masterKey,
        item.id,
        item.upc,
        item.defaultVariantId,
        ...item.variants.flatMap((variant) => [variant.masterKey, variant.id, variant.upc]),
        ...browseTileKeys(item),
      ]).filter((value): value is string => Boolean(value && String(value).trim()))
    ),
  ];
}

async function hydrateBrowseSlice(
  slice: BrowseTile[],
  request: BrowseQuery,
  query: string | undefined,
  locationId: string | undefined,
  gapSource: Array<BrowseProduct | BrowseTile>,
  gapsFromVariants = false
): Promise<{ items: BrowseTile[]; warnings: string[]; dropped: number; aligned: Array<BrowseTile | null> }> {
  if (slice.length === 0) return { items: [], warnings: [], dropped: 0, aligned: [] };
  const lookup = {
    ...(request.zipCode ? { zipCode: request.zipCode } : {}),
    ...(locationId ? { locationId } : {}),
  };
  const keysSent = sliceLookupKeys(slice);
  let stored = await readOffersForMasterKeys(keysSent, lookup);
  for (let attempt = 0; attempt < 3 && stored.records.length === 0; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 25 * attempt));
    stored = await readOffersForMasterKeys(keysSent, attempt === 2 ? {} : lookup);
  }
  const records = scrambleHydrationKeysForTests
    ? stored.records.map((record) => {
        const { masterKey: _masterKey, upc: _upc, productId: _productId, retailerItemId: _retailerItemId, ...rest } = record;
        return rest;
      })
    : stored.records;
  const hydrated = groupBrowseFamilies(collapseNearDuplicateProducts(groupOffersByUpc(records))).map((tile) =>
    preferPackFromQuery(tile, query || "")
  );
  const byKey = indexHydratedTiles(hydrated);
  const seenIds = new Set<string>();
  const items: Array<BrowseTile | null> = [];
  let dropped = 0;
  let missedKey = 0;
  let droppedByRelease = 0;
  let droppedDup = 0;
  for (const item of slice) {
    const real = findHydratedTile(item, byKey);
    if (!real) {
      dropped += 1;
      missedKey += 1;
      items.push(null);
      continue;
    }
    const kept = restrictReleaseTile(
      withVariantGaps(real, gapsFromVariants ? real.variants : (gapSource as BrowseProduct[]))
    );
    if (!kept || droppedByReleaseHook(real) || droppedByReleaseHook(item)) {
      dropped += 1;
      droppedByRelease += 1;
      items.push(null);
      continue;
    }
    if (seenIds.has(kept.id)) {
      dropped += 1;
      droppedDup += 1;
      items.push(null);
      continue;
    }
    seenIds.add(kept.id);
    items.push(kept);
  }
  if (items.every((item) => !item) && hydrated.length > 0 && droppedByRelease < slice.length) {
    const fallback: Array<BrowseTile | null> = [];
    const used = new Set<string>();
    for (const tile of hydrated) {
      const kept = restrictReleaseTile(
        withVariantGaps(tile, gapsFromVariants ? tile.variants : (gapSource as BrowseProduct[]))
      );
      if (!kept || used.has(kept.id)) {
        fallback.push(null);
        continue;
      }
      used.add(kept.id);
      fallback.push(kept);
    }
    const recovered = fallback.filter((item): item is BrowseTile => Boolean(item));
    if (recovered.length > 0) {
      console.warn(`browse hydration recovered ${recovered.length} rows after dropping ${slice.length} ranked keys`);
      return {
        items: recovered,
        warnings: stored.warnings,
        dropped: Math.max(0, slice.length - recovered.length),
        aligned: slice.map((_, index) => recovered[index] ?? null),
      };
    }
  }
  if (dropped > 0) {
    console.warn(
      `browse hydration dropped ${dropped} of ${slice.length} ranked rows keysSent=${keysSent.length} mastersFound=${stored.mastersFound ?? 0} recordsFound=${stored.records.length} hydratedCount=${hydrated.length} missedKey=${missedKey} droppedByRelease=${droppedByRelease} droppedDup=${droppedDup} warnings=${stored.warnings.length}`
    );
  }
  return { items: items.filter((item): item is BrowseTile => Boolean(item)), warnings: stored.warnings, dropped, aligned: items };
}

async function fillHydratedBrowsePage(
  sorted: BrowseTile[],
  offset: number,
  pageLimit: number,
  request: BrowseQuery,
  query: string | undefined,
  locationId: string | undefined,
  gapSource: Array<BrowseProduct | BrowseTile>,
  alreadyHydrated: boolean,
  gapsFromVariants = false
): Promise<{ items: Array<BrowseTile & { gaps: CatalogGap[] }>; nextCursor: string | null; warnings: string[] }> {
  const start = Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0;
  const collected: Array<BrowseTile & { gaps: CatalogGap[] }> = [];
  const seenIds = new Set<string>();
  const warnings: string[] = [];
  let cursor = start;
  while (collected.length < pageLimit && cursor < sorted.length) {
    const window = sorted.slice(cursor, cursor + pageLimit);
    if (window.length === 0) break;
    const aligned: Array<BrowseTile | null> = [];
    if (alreadyHydrated) {
      for (const family of window) {
        aligned.push(restrictReleaseTile(withVariantGaps(family, gapSource as BrowseProduct[])));
      }
    } else {
      let hydrated = await hydrateBrowseSlice(window, request, query, locationId, gapSource, gapsFromVariants);
      if (hydrated.items.length === 0 && window.length > 0) {
        hydrated = await hydrateBrowseSlice(window, request, query, locationId, gapSource, gapsFromVariants);
      }
      warnings.push(...hydrated.warnings);
      aligned.push(...hydrated.aligned);
      if (hydrated.items.length === 0 && window.length > 0) {
        console.warn(`browse page at cursor ${cursor} hydrated 0 of ${window.length} ranked rows`);
        cursor += window.length;
        continue;
      }
    }
    let consumed = 0;
    for (const item of aligned) {
      consumed += 1;
      if (!item || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      collected.push(withVariantGaps(item, gapsFromVariants ? item.variants : (gapSource as BrowseProduct[])));
      if (collected.length >= pageLimit) break;
    }
    cursor += consumed > 0 ? consumed : window.length;
  }
  if (collected.length === 0 && start < sorted.length) {
    console.warn(`browse returned 0 items while ${sorted.length - start} ranked rows remained`);
  }
  const nextCursor = collected.length === 0 ? null : cursor < sorted.length ? String(cursor) : null;
  return { items: collected.slice(0, pageLimit), nextCursor, warnings };
}

async function browseDatabaseCatalog(
  request: BrowseQuery,
  query: string | undefined,
  departmentId: string | undefined,
  pageLimit: number
): Promise<BrowsePage | null> {
  const masterScope = await loadMasterScope(
    {
      ...(departmentId && departmentId !== "all" ? { departmentId } : {}),
      ...(query ? { query } : {}),
      maxScan: ingestConfig().browseScan,
    },
    request.zipCode
  );
  if (!masterScope.liveCatalog && masterScope.masters.length === 0) return null;
  const sort = request.sort ?? "relevance";
  const rankedKey = [
    request.zipCode ?? "none",
    departmentId ?? "all",
    (query ?? "").trim().toLowerCase(),
    sort,
    request.subcategory ?? "",
    request.brand ?? "",
    request.store ?? "",
    request.storeBrand ? "1" : "",
    request.onSale ? "1" : "",
    request.minPrice ?? "",
    request.maxPrice ?? "",
    request.sizeClass ?? "",
  ].join("|");
  const rankedHit = rankedScopeCache.get(rankedKey);
  if (rankedHit && rankedHit.expiresAt > Date.now() && !request.store && !request.onSale && request.minPrice === undefined && request.maxPrice === undefined && !request.sizeClass && sort === "relevance") {
    const offset = Number(request.cursor ?? "0");
    const locationId = await krogerLocation(request.zipCode, false);
    const filled = await fillHydratedBrowsePage(
      rankedHit.sorted,
      offset,
      pageLimit,
      request,
      query,
      locationId,
      rankedHit.sorted,
      false,
      true
    );
    return {
      items: filled.items,
      total: rankedHit.total,
      nextCursor: filled.nextCursor,
      facets: rankedHit.facets,
      coverage: restrictReleaseCoverage(catalogCoverage({ ...coverageFlags(), stored: true })),
      warnings: filled.warnings,
      cached: true,
      catalogSource: "database",
      partial: Boolean(masterScope.capped) || filled.nextCursor != null,
    };
  }
  const offered = masterScope.offered ?? (await keysWithLiveOffers(masterScope.masters.map((master) => master.key)));
  masterScope.offered = offered;
  const stubs = masterScope.masters.filter((master) => offered.has(master.key)).map(stubProduct);
  const filters = {
    ...(query ? { query } : {}),
    ...(departmentId && departmentId !== "all" ? { departmentId } : {}),
    ...(request.subcategory ? { subcategory: request.subcategory } : {}),
    ...(request.brand ? { brand: request.brand } : {}),
    ...(request.storeBrand ? { storeBrand: true } : {}),
    ...(request.sizeClass ? { sizeClass: request.sizeClass } : {}),
  };
  const facetPool = filterProducts(stubs, {
    ...(query ? { query } : {}),
    ...(departmentId && departmentId !== "all" ? { departmentId } : {}),
  });
  let filtered = filterProducts(stubs, filters);
  if (query && filtered.length === 0) {
    const broader = broadenQuery(query);
    if (broader) filtered = filterProducts(stubs, { ...filters, query: broader });
  }
  const needsAllOffers =
    Boolean(request.store) ||
    Boolean(request.onSale) ||
    request.minPrice !== undefined ||
    request.maxPrice !== undefined ||
    Boolean(request.sizeClass) ||
    sort === "price" ||
    sort === "unitPrice" ||
    sort === "onSale";
  const locationId = await krogerLocation(request.zipCode, false);
  let products = stubs;
  if (needsAllOffers) {
    const stored = await readOffersForMasterKeys(
      filtered.map((product) => product.id),
      {
        ...(request.zipCode ? { zipCode: request.zipCode } : {}),
        ...(locationId ? { locationId } : {}),
      }
    );
    products = groupOffersByUpc(stored.records);
    masterScope.warnings.push(...stored.warnings);
    filtered = filterProducts(products, {
      ...filters,
      ...(request.store ? { store: request.store } : {}),
      ...(request.onSale ? { onSale: true } : {}),
      ...(request.minPrice !== undefined ? { minPrice: request.minPrice } : {}),
      ...(request.maxPrice !== undefined ? { maxPrice: request.maxPrice } : {}),
    });
  }
  filtered = filtered.flatMap((product) => {
    const kept = restrictReleaseProduct(product);
    return kept ? [kept] : [];
  });
  const collapsed = collapseNearDuplicateProducts(filtered);
  const families = groupBrowseFamilies(collapsed).map((tile) => preferPackFromQuery(tile, query || ""));
  const familyId = query ? familyFromQuery(query) : "";
  const ranked = rankSearchResults(families, { query: query || "", family: familyId });
  const sorted =
    query && sort === "relevance"
      ? diversifyFamilies(ranked)
      : query
        ? diversifyFamilies(sortProducts(families, sort, filters))
        : sortProducts(families, sort, filters);
  const offset = Number(request.cursor ?? "0");
  const filled = await fillHydratedBrowsePage(
    sorted,
    offset,
    pageLimit,
    request,
    query,
    locationId,
    products,
    needsAllOffers,
    true
  );
  masterScope.warnings.push(...filled.warnings);
  const facets = facetsFor(facetPool);
  facets.stores = ["Kroger", "Walmart"].filter((store) => isReleaseStore(store));
  if (filled.items.length > 0) {
    rankedScopeCache.set(rankedKey, {
      expiresAt: Date.now() + SCOPE_FRESH_MS,
      sorted,
      facets,
      total: sorted.length,
    });
  }
  if (rankedScopeCache.size > 80) {
    const oldest = rankedScopeCache.keys().next().value;
    if (oldest) rankedScopeCache.delete(oldest);
  }
  return {
    items: filled.items,
    total: sorted.length,
    nextCursor: filled.nextCursor,
    facets,
    coverage: restrictReleaseCoverage(catalogCoverage({ ...coverageFlags(), stored: true })),
    warnings: masterScope.warnings,
    cached: masterScope.cached,
    catalogSource: "database",
    partial: Boolean(masterScope.capped) || filled.nextCursor != null,
  };
}

export async function browseCatalog(request: BrowseQuery): Promise<BrowsePage> {
  if (browsePauseMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, browsePauseMs));
  }
  const query = request.query ? spokenTranscriptAliases(request.query).trim() : request.query?.trim();
  const departmentId = request.departmentId?.trim();
  const pageLimit = Math.min(Math.max(request.limit ?? 24, 1), 48);
  if (ingestConfig().dbFirst && mongoose.connection.readyState === 1) {
    const databasePage = await browseDatabaseCatalog(request, query, departmentId, pageLimit);
    if (databasePage) return databasePage;
  }
  const scope = await loadScope(
    {
      ...(departmentId && departmentId !== "all" ? { departmentId } : {}),
      ...(query ? { query } : {}),
      maxScan: ingestConfig().browseScan,
    },
    request.zipCode
  );

  const filters = {
    ...(query ? { query } : {}),
    ...(departmentId && departmentId !== "all" ? { departmentId } : {}),
    ...(request.subcategory ? { subcategory: request.subcategory } : {}),
    ...(request.store ? { store: request.store } : {}),
    ...(request.brand ? { brand: request.brand } : {}),
    ...(request.onSale ? { onSale: true } : {}),
    ...(request.storeBrand ? { storeBrand: true } : {}),
    ...(request.minPrice !== undefined ? { minPrice: request.minPrice } : {}),
    ...(request.maxPrice !== undefined ? { maxPrice: request.maxPrice } : {}),
    ...(request.sizeClass ? { sizeClass: request.sizeClass } : {}),
  };
  const facetPool = filterProducts(scope.products, {
    ...(query ? { query } : {}),
    ...(departmentId && departmentId !== "all" ? { departmentId } : {}),
  });
  const familyId = query ? familyFromQuery(query) : "";
  let filtered = familyId ? preferRealImages(filterProducts(scope.products, filters)) : filterProducts(scope.products, filters);
  filtered = filtered.flatMap((product) => {
    const kept = restrictReleaseProduct(product);
    return kept ? [kept] : [];
  });
  if (query && filtered.length === 0) {
    const broader = broadenQuery(query);
    if (broader) {
      filtered = filterProducts(scope.products, { ...filters, query: broader });
    }
  }
  const collapsed = collapseNearDuplicateProducts(filtered);
  const families = groupBrowseFamilies(collapsed).map((tile) => preferPackFromQuery(tile, query || ""));
  const sort = request.sort ?? "relevance";
  const ranked = rankSearchResults(families, { query: query || "", family: familyId });
  const sorted =
    query && sort === "relevance"
      ? diversifyFamilies(ranked)
      : query
        ? diversifyFamilies(sortProducts(families, sort, filters))
        : sortProducts(families, sort, filters);
  const offset = Number(request.cursor ?? "0");
  const limit = Math.min(Math.max(request.limit ?? 24, 1), 48);
  const page = paginateProducts(sorted, offset, limit);
  const seenIds = new Set<string>();
  const items = page.items
    .map((family) => withVariantGaps(family, scope.products))
    .flatMap((family) => {
      const kept = restrictReleaseTile(family);
      if (!kept || seenIds.has(kept.id)) return [];
      seenIds.add(kept.id);
      return [kept];
    });

  let weeklyAdBanners: WeeklyAdBannerHit[] | undefined;
  if (request.zipCode && flippConsumerEnabled() && !scope.fromDatabase) {
    try {
      weeklyAdBanners = await withDeadline(listWeeklyAdBanners(request.zipCode), 400, []);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      scope.warnings.push(`Weekly-ad banner list failed: ${message}`);
    }
  }

  const facets = facetsFor(facetPool);
  facets.stores = facets.stores.filter((store) => isReleaseStore(store));

  return {
    items,
    total: page.total,
    nextCursor: page.nextCursor,
    facets,
    coverage: restrictReleaseCoverage(catalogCoverage({ ...coverageFlags(), stored: scope.fromDatabase })),
    ...(weeklyAdBanners ? { weeklyAdBanners: restrictReleaseBanners(weeklyAdBanners) } : {}),
    warnings: scope.warnings,
    cached: scope.cached,
    catalogSource: scope.fromDatabase ? "database" : catalogSourceOf(scope.products),
    partial: Boolean(scope.capped) || page.nextCursor != null,
  };
}

export async function suggestCatalog(query: string, limit = 8): Promise<BrowseProduct[]> {
  const q = spokenTranscriptAliases(query).trim();
  if (q.length < 1) {
    return [];
  }
  if (ingestConfig().dbFirst && mongoose.connection.readyState === 1) {
    const stored = await readStoredRecords({ query: q, maxScan: 48 });
    if (stored.records.length > 0) {
      const matches = sortProducts(filterProducts(groupOffersByUpc(stored.records), { query: q }), "relevance", { query: q }).flatMap((product) => {
        const kept = restrictReleaseProduct(product);
        return kept ? [kept] : [];
      });
      return rankSearchResults(groupBrowseFamilies(matches), { query: q, family: familyFromQuery(q) })
        .slice(0, Math.min(Math.max(limit, 1), 12))
        .map((tile) => preferPackFromQuery(tile, q));
    }
  }
  const known = await loadKnownProducts({ queries: [q] });
  const matches = sortProducts(filterProducts(known, { query: q }), "relevance", { query: q }).flatMap((product) => {
    const kept = restrictReleaseProduct(product);
    return kept ? [kept] : [];
  });
  return rankSearchResults(groupBrowseFamilies(matches), { query: q, family: familyFromQuery(q) })
    .slice(0, Math.min(Math.max(limit, 1), 12))
    .map((tile) => preferPackFromQuery(tile, q));
}

export async function getBrowseProduct(id: string): Promise<(BrowseProduct & { gaps: CatalogGap[] }) | null> {
  if (ingestConfig().dbFirst && mongoose.connection.readyState === 1) {
    const records = await readStoredById(id);
    if (records.length > 0) {
      const departmentId = records[0]?.departmentId;
      const mates = await readStoredRecords(departmentId ? { departmentId, maxScan: 24 } : { maxScan: 24 });
      const products = groupOffersByUpc(mates.records);
      const product = products.find((entry) => entry.id === id) ?? groupOffersByUpc(records)[0];
      if (product) {
        const kept = restrictReleaseProduct(product);
        if (!kept) return null;
        return { ...annotateBrowseProduct(kept), gaps: gapsForProduct(kept, products, GAP_STORES) };
      }
    }
  }
  const known = await loadKnownProducts();
  const product = known.find((entry) => entry.id === id);
  if (!product) {
    return null;
  }
  const kept = restrictReleaseProduct(product);
  if (!kept) return null;
  return { ...annotateBrowseProduct(kept), gaps: gapsForProduct(kept, known, GAP_STORES) };
}

function withVariantGaps(family: BrowseTile, pool: BrowseProduct[]): BrowseTile & { gaps: CatalogGap[] } {
  const variants = family.variants.map((variant) => ({
    ...variant,
    gaps: gapsForProduct(variant, pool, GAP_STORES),
  }));
  const selected = variants.find((variant) => variant.id === family.defaultVariantId) ?? variants[0];
  return {
    ...family,
    variants,
    gaps: selected?.gaps ?? [],
  };
}

export function resetBrowseMemoryCache(): void {
  memoryCache.clear();
  scopeCache.clear();
  masterScopeCache.clear();
  rankedScopeCache.clear();
  scrambleHydrationKeysForTests = false;
  dropReleaseNameForTests = null;
}
