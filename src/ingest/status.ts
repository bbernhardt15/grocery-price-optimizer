import { timingSafeEqual } from "node:crypto";
import type { PipelineStage } from "mongoose";
import { DEPARTMENTS, departmentById, mapToDepartment, SUSPICIOUS_NON_GROCERY_NAME, suspiciousNonGroceryHint } from "../catalog/departments";
import { identifyFamily, summarizeFamilyRows } from "../catalog/family";
import { krogerProductIdForLookup, walmartUpcForLookup } from "../catalog/normalize";
import { effectiveShares, estimateStorageBytes, ingestConfig, lookupCallsForTick, staleBudgetMode, staleRatioOf, walmartEffectiveShares } from "./config";
import { utcDay, type IngestErrorDetail } from "./budget";
import { matchProgress, nextKrogerLookups, nextWalmartLookups, type LookupPick } from "./crossLookup";
import { IngestBudget, IngestCheckpoint, CatalogMaster, CatalogOffer, ShopperZip } from "./models";
import { recategorizeProgress } from "./maintenance";
import { refreshActivityToday, refreshQueueSize } from "./refresh";
import { KROGER_PRODUCT_ID_BATCH } from "./krogerBatch";
import { loopSnapshot } from "../runtime/loopGuard";

export function presentIngestError(entry: unknown): IngestErrorDetail | { message: string } {
  if (typeof entry === "string") {
    return { message: entry };
  }
  if (entry && typeof entry === "object") {
    const record = entry as Partial<IngestErrorDetail> & { params?: unknown };
    const params =
      record.params && typeof record.params === "object"
        ? (record.params as IngestErrorDetail["params"])
        : {};
    return {
      provider: typeof record.provider === "string" ? record.provider : "unknown",
      status: typeof record.status === "number" ? record.status : null,
      message: typeof record.message === "string" ? record.message : "Ingest error",
      params,
      ...(typeof record.body === "string" && record.body ? { body: record.body } : {}),
      ...(record.headers && typeof record.headers === "object" ? { headers: stringHeaders(record.headers) } : {}),
      at: typeof record.at === "string" ? record.at : "",
    };
  }
  return { message: String(entry) };
}

function stringHeaders(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const out: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "string" && entry.trim()) {
      out[key] = entry;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

type MasterCensus = {
  localWalmart: number;
  localOther: number;
  krogerOnly: number;
  walmartUpc: number;
  merged: number;
  otherUpc: number;
};

const EMPTY_CENSUS: MasterCensus = {
  localWalmart: 0,
  localOther: 0,
  krogerOnly: 0,
  walmartUpc: 0,
  merged: 0,
  otherUpc: 0,
};

/** How the product cap is filled: shadow keys vs Kroger-only vs Walmart UPC vs merged. */
async function masterKeyCensus(): Promise<MasterCensus> {
  const local = { $regexMatch: { input: "$key", regex: "^local:" } };
  const localWalmart = { $regexMatch: { input: "$key", regex: "^local:walmart:" } };
  const notLocal = { $not: [local] };
  const hasWalmart = { $gt: [{ $strLenCP: { $ifNull: ["$walmartItemId", ""] } }, 0] };
  const hasKroger = { $gt: [{ $strLenCP: { $ifNull: ["$krogerProductId", ""] } }, 0] };
  const noWalmart = { $eq: [{ $strLenCP: { $ifNull: ["$walmartItemId", ""] } }, 0] };
  const noKroger = { $eq: [{ $strLenCP: { $ifNull: ["$krogerProductId", ""] } }, 0] };
  const count = (match: object) => ({ $sum: { $cond: [match, 1, 0] } });
  const [row] = await CatalogMaster.aggregate<MasterCensus & { _id: null }>([
    {
      $group: {
        _id: null,
        localWalmart: count(localWalmart),
        localOther: count({ $and: [local, { $not: [localWalmart] }] }),
        merged: count({ $and: [notLocal, hasWalmart, hasKroger] }),
        krogerOnly: count({ $and: [notLocal, hasKroger, noWalmart] }),
        walmartUpc: count({ $and: [notLocal, hasWalmart, noKroger] }),
        otherUpc: count({ $and: [notLocal, noWalmart, noKroger] }),
      },
    },
  ] as PipelineStage[]);
  if (!row) {
    return EMPTY_CENSUS;
  }
  return {
    localWalmart: row.localWalmart ?? 0,
    localOther: row.localOther ?? 0,
    krogerOnly: row.krogerOnly ?? 0,
    walmartUpc: row.walmartUpc ?? 0,
    merged: row.merged ?? 0,
    otherUpc: row.otherUpc ?? 0,
  };
}

function seedLocationsFrom(checkpoint: unknown, seedZips: string[]): Array<{ zip: string; locationId: string }> {
  if (!checkpoint || typeof checkpoint !== "object") {
    return [];
  }
  const locations = (checkpoint as { locations?: unknown }).locations;
  if (!Array.isArray(locations)) {
    return [];
  }
  const rows: Array<{ zip: string; locationId: string }> = [];
  for (const entry of locations) {
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const zip = String((entry as { zip?: unknown }).zip ?? "");
    const locationId = String((entry as { locationId?: unknown }).locationId ?? "");
    if (seedZips.includes(zip) && locationId) {
      rows.push({ zip, locationId });
    }
  }
  return rows;
}

export function adminTokenConfigured(): boolean {
  return Boolean(process.env.ADMIN_TOKEN?.trim());
}

export function adminAuthorized(header: string | undefined): boolean {
  const expected = process.env.ADMIN_TOKEN?.trim() ?? "";
  if (!expected || !header) {
    return false;
  }
  const presented = header.replace(/^Bearer\s+/i, "").trim();
  const left = Buffer.from(presented);
  const right = Buffer.from(expected);
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}

export async function catalogStatus() {
  const config = ingestConfig();
  const now = new Date();
  const day = utcDay(now);
  const [products, offers, stale, discontinued, byStore, byDepartment, checkpoints, budgets, zips, masters, walmartLookups, krogerLookups, progress, refreshQueue, refreshActivity, recategorize, scopeProducts, scopeOffers] = await Promise.all([
    CatalogMaster.countDocuments(),
    CatalogOffer.countDocuments(),
    CatalogOffer.countDocuments({ status: "stale" }),
    CatalogOffer.countDocuments({ status: "discontinued" }),
    CatalogOffer.aggregate<{ _id: string; count: number }>([
      { $match: { status: { $ne: "discontinued" } } },
      { $group: { _id: "$storeName", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    CatalogMaster.aggregate<{ _id: string; count: number }>([
      { $match: { status: { $ne: "discontinued" }, outOfScope: { $ne: true } } },
      { $group: { _id: "$departmentId", count: { $sum: 1 } } },
    ]),
    IngestCheckpoint.find().lean(),
    IngestBudget.find({ day }).lean<Array<{ provider: string; calls: number }>>(),
    ShopperZip.find({ hits: { $gt: 0 } }).sort({ lastSeenAt: -1 }).limit(config.shopperZipLimit).lean(),
    masterKeyCensus(),
    CatalogMaster.countDocuments({ matchWalmartAt: { $type: "date" } }),
    CatalogMaster.countDocuments({ matchKrogerAt: { $type: "date" } }),
    matchProgress(now),
    refreshQueueSize(now),
    refreshActivityToday(now),
    recategorizeProgress(),
    CatalogMaster.aggregate<{ _id: { departmentId: string; out: boolean }; count: number }>([
      {
        $group: {
          _id: {
            departmentId: { $ifNull: ["$departmentId", "unknown"] },
            out: { $eq: ["$outOfScope", true] },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    CatalogOffer.aggregate<{ _id: boolean; count: number }>([
      { $group: { _id: { $eq: ["$outOfScope", true] }, count: { $sum: 1 } } },
    ]),
  ]);
  const departmentCounts = Object.fromEntries(DEPARTMENTS.map((department) => [department.id, 0]));
  for (const row of byDepartment) {
    departmentCounts[row._id] = row.count;
  }
  const used = Object.fromEntries(budgets.map((row) => [row.provider, row.calls]));
  const bytes = estimateStorageBytes(products, offers);
  const krogerRun = checkpoints.find((row) => row.provider === "kroger");
  const shelf = Math.max(0, offers - discontinued);
  const staleRatio = staleRatioOf(stale, shelf);
  const walmartShares = walmartEffectiveShares({
    staleRatio,
    lookupShare: config.matchLookupShare,
    refreshShare: config.refreshShareWalmart,
    staleDiscoveryShare: config.staleDiscoveryShare,
    staleLookupShare: config.staleLookupShare,
  });
  const krogerShares = effectiveShares({
    staleRatio,
    lookupShare: config.matchLookupShare,
    refreshShare: config.refreshShareKroger,
    staleDiscoveryShare: config.staleDiscoveryShare,
    staleLookupShare: config.staleLookupShare,
  });
  const refreshed = refreshActivity.refreshed;
  const scopeByDepartment: Record<string, { inScope: number; outOfScope: number }> = {};
  let inScopeProducts = 0;
  let outOfScopeProducts = 0;
  for (const row of scopeProducts) {
    const id = row._id?.departmentId || "unknown";
    const bucket = scopeByDepartment[id] ?? { inScope: 0, outOfScope: 0 };
    if (row._id?.out) {
      bucket.outOfScope += row.count;
      outOfScopeProducts += row.count;
    } else {
      bucket.inScope += row.count;
      inScopeProducts += row.count;
    }
    scopeByDepartment[id] = bucket;
  }
  let inScopeOffers = 0;
  let outOfScopeOffers = 0;
  for (const row of scopeOffers) {
    if (row._id) outOfScopeOffers += row.count;
    else inScopeOffers += row.count;
  }
  return {
    enabled: config.enabled,
    dbFirst: config.dbFirst,
    day,
    loop: loopSnapshot(),
    counts: {
      products,
      offers,
      staleOffers: stale,
      discontinuedOffers: discontinued,
      refreshQueue,
      refreshedToday: refreshed,
      byStore: Object.fromEntries(byStore.map((row) => [row._id, row.count])),
      byDepartment: departmentCounts,
      masters,
    },
    refresh: {
      share: config.refreshShare,
      shareWalmart: config.refreshShareWalmart,
      adaptedShareWalmart: walmartShares.adaptedRefreshShare,
      shareKroger: config.refreshShareKroger,
      staleRatio,
      staleOffers: stale,
      shelfOffers: shelf,
      mode: staleBudgetMode(staleRatio),
      effective: {
        walmart: {
          mode: walmartShares.mode,
          refreshShare: walmartShares.refreshShare,
          lookupShare: walmartShares.lookupShare,
          discoveryShare: walmartShares.discoveryShare,
        },
        kroger: {
          mode: krogerShares.mode,
          refreshShare: krogerShares.refreshShare,
          lookupShare: krogerShares.lookupShare,
          discoveryShare: krogerShares.discoveryShare,
        },
      },
      queue: refreshQueue,
      refreshedToday: refreshed,
      callsToday: refreshActivity.calls,
      attemptedToday: refreshActivity.attempted,
      batchSize: config.walmartLookupBatch,
      krogerBatchSize: KROGER_PRODUCT_ID_BATCH,
      staleDiscoveryShare: config.staleDiscoveryShare,
      staleLookupShare: config.staleLookupShare,
      note: "Refresh uses CATALOG_REFRESH_SHARE_WALMART (default CATALOG_REFRESH_SHARE, 0.3) and CATALOG_REFRESH_SHARE_KROGER (default 0.6), inside the same daily budgets and the Walmart 429 pause. Kroger refresh stays on while match lookup is paused, and it sends the stored 13-digit product id. adaptedShareWalmart is the share the Walmart tick actually uses: it rises while staleRatio is above 30% and drops to half of CATALOG_REFRESH_SHARE_WALMART when staleRatio is under 25%. The daily cap and the minimum gap are not raised. staleRatio is stale offers divided by offers that are not discontinued. Out-of-scope offers are discontinued by the scope job, so they leave this ratio. Above 30% Walmart refresh still goes first and keeps CATALOG_STALE_DISCOVERY_SHARE on crawling; the Walmart match floor is given to refresh until the shelf is under 30%. Kroger keeps CATALOG_STALE_LOOKUP_SHARE. callsToday is HTTP calls spent on refresh. attemptedToday is offers those calls asked about. A Walmart batch of batchSize ids is one call. A Kroger refresh batch of krogerBatchSize product ids at one location is one call. Saved lists, shared lists, usuals, and trip-plan lines (catalog demand kind list) go first, then popular items (demand with at least 3 hits), price watches, recent searches, merged products, and the oldest stale offer. A miss waits a day. Three misses mark the offer out of stock and skip it. Offers marked refreshExcluded or outOfScope are skipped. Produce PLUs are not turned into Walmart UPCs. Daily caps are not raised. Nothing is deleted.",
    },
    match: {
      merged: masters.merged,
      walmartLookups,
      krogerLookups,
      queue: progress.queue,
      hitRate: progress.hitRate,
      cooldowns: progress.cooldowns,
      holds: progress.holds,
      mergedToday: progress.mergedToday,
      lookupShare: progress.lookupShare,
      effectiveLookupShare: {
        walmart: walmartShares.lookupShare,
        kroger: krogerShares.lookupShare,
      },
      retryDays: progress.retryDays,
      walmartBatch: progress.walmartBatch,
      krogerBatch: progress.krogerBatch,
      note: "Lookups take a share of each Walmart and Kroger tick, inside the existing daily budgets and the Walmart 429 pause. Match lookup stays paused until KROGER_MATCH_LOOKUP_PAUSED is 0, false, or off. Name matching stays off until KROGER_NAME_MATCH is 1, true, or on. Kroger sends one 13-digit productId: the UPC-A check digit is dropped (even when it fails GS1, and when a leading zero was lost) and the body is zero-padded, so 070708200500 and 70708200500 become 0007070820050. A 13-digit Kroger id is sent unchanged when it is not a UPC-A wrapped as EAN-13, including when its last digit accidentally passes the GTIN check. A produce PLU (4 digits from 3000 to 4999, or a 9 in front of that PLU) is zero-padded to 13 digits and looked up, including when it was stored already padded. That PLU is not turned into a Walmart UPC. Walmart 009999 placeholders are not looked up. A Kroger 429 pauses the crawl: the wait doubles from 30 seconds and a longer Retry-After wins, so the next ticks do not add another error. Stored UPCs use that same id when it still matches the Walmart code. Only grocery-store products with a real UPC (valid length and check digit, or the stored 13-digit form of one) are queued. Saved lists, usuals, shared lists, and recent trip plans are looked up before grocery departments, then household, baby, personal care, and pet. General merchandise, bad check digits, and household rows that are not paper, cleaning, or laundry are not looked up. Match lookups use the first resolved store, not the ZIP the crawl cursor is on. An empty id at that store is tried once without a location before it is a miss. hitRate.krogerAttempts counts items, one per product. hitRate.krogerCalls counts HTTP calls. Up to krogerBatch product ids share one call. Ids missing from that response continue one at a time at the other nearby stores, then with no location. A name search runs only when KROGER_NAME_MATCH is on, and only after the cleaned filter.term is built. Produce, meat, and bakery bind only when the commodity, weight, count, organic, cut, and lean match; a mismatch stays unmatched. hitRate.krogerByDepartment is today's attempts, hits, and rate per department. hitRate.krogerMisses and hitRate.walmartMisses are today's attempts minus hits. cooldowns counts masters already tried that still lack the other store id and are inside the retry window. holds counts server-error holds that have not expired. A 400 or an empty id is a miss and does not advance the location error streak. A 503 or 504 is not a miss and is not counted in the hit rate. Those calls are retried with backoff and refunded, then the product waits out the match cooldown instead of being sampled again the next day. A real miss waits out the same cooldown. Nothing is deleted.",
    },
    scope: {
      inScopeProducts,
      outOfScopeProducts,
      inScopeOffers,
      outOfScopeOffers,
      byDepartment: scopeByDepartment,
      staleRatio,
      note: "outOfScope is the persisted flag. Search, plans, and shelf counts skip those rows. GET /api/admin/catalog/deactivate-out-of-scope is a dry run that classifies the live catalog. POST { \"apply\": true } sets the flag and discontinues the rows. Nothing is hard-deleted.",
    },
    recategorize,
    caps: {
      maxProducts: config.maxProducts,
      maxOffers: config.maxOffers,
      productsRemaining: Math.max(0, config.maxProducts - products),
      offersRemaining: Math.max(0, config.maxOffers - offers),
    },
    storage: {
      estimatedBytes: bytes,
      estimatedMegabytes: Math.round((bytes / 1_000_000) * 10) / 10,
      note: "Estimate is about 1.2 KB per product master and 0.4 KB per offer, before indexes. Indexes are often about the same size again.",
    },
    budget: {
      walmart: {
        used: used.walmart ?? 0,
        limit: config.walmartDailyBudget,
        remaining: Math.max(0, config.walmartDailyBudget - (used.walmart ?? 0)),
        minIntervalMs: config.walmartMinIntervalMs,
      },
      kroger: {
        used: used.kroger ?? 0,
        limit: config.krogerDailyBudget,
        remaining: Math.max(0, config.krogerDailyBudget - (used.kroger ?? 0)),
        minIntervalMs: config.krogerMinIntervalMs,
      },
      krogerLocations: {
        used: used["kroger-locations"] ?? 0,
        limit: config.locationDailyBudget,
        remaining: Math.max(0, config.locationDailyBudget - (used["kroger-locations"] ?? 0)),
        minIntervalMs: config.krogerMinIntervalMs,
      },
    },
    runs: checkpoints.map((row) => {
      const checkpoint = row.checkpoint as { cooldownUntil?: unknown } | undefined;
      const cooldownUntil = typeof checkpoint?.cooldownUntil === "string" ? checkpoint.cooldownUntil : null;
      return {
        provider: row.provider,
        status: row.status,
        calls: row.calls,
        upserted: row.upserted,
        cycles: row.cycles,
        lastStartedAt: row.lastStartedAt,
        lastFinishedAt: row.lastFinishedAt,
        lastError: row.lastError,
        cooldownUntil,
        errors: (row.recentErrors ?? []).map((entry) => presentIngestError(entry)),
        checkpoint: row.checkpoint,
      };
    }),
    shopperZips: zips.map((row) => ({
      zip: row.zip,
      hits: row.hits,
      lastSeenAt: row.lastSeenAt,
      locationId: row.locationId,
    })),
    seedZips: config.seedZips,
    seedLocations: seedLocationsFrom(krogerRun?.checkpoint, config.seedZips),
  };
}

function storesOf(row: { walmartItemId?: string; krogerProductId?: string }): string {
  const stores = [
    row.krogerProductId?.trim() ? "kroger" : "",
    row.walmartItemId?.trim() ? "walmart" : "",
  ].filter(Boolean);
  return stores.join("+") || "none";
}

function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * Random masters in one department, with the rule the current mapper would use.
 * Compact so a PowerShell paste stays small.
 */
export async function catalogSample(department: string, rawLimit: number): Promise<
  | { error: string }
  | {
      department: string;
      n: number;
      items: Array<{
        name: string;
        brand: string;
        stores: string;
        paths: string;
        stored: string;
        now: string;
        rule: string;
        familyKey: string;
        familyName: string;
        variantLabel: string;
      }>;
    }
> {
  const known = departmentById(department);
  if (!known) {
    return { error: `Unknown department "${department}".` };
  }
  const limit = Math.min(50, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 20));
  const rows = await CatalogMaster.aggregate<
    {
      name?: string;
      brand?: string;
      size?: string;
      walmartItemId?: string;
      krogerProductId?: string;
      categoryPaths?: string[];
      departmentId?: string;
    }
  >([
    { $match: { departmentId: known.id, status: { $ne: "discontinued" } } },
    { $sample: { size: limit } },
    { $project: { name: 1, brand: 1, size: 1, walmartItemId: 1, krogerProductId: 1, categoryPaths: 1, departmentId: 1 } },
  ]);
  const items = rows.map((row) => {
    const paths = row.categoryPaths ?? [];
    const mapped = mapToDepartment(paths, row.name ?? "");
    const family = identifyFamily({
      brand: row.brand,
      name: row.name,
      size: row.size,
      departmentId: row.departmentId,
    });
    return {
      name: clip(row.name ?? "", 80),
      brand: clip(row.brand ?? "", 40),
      stores: storesOf(row),
      paths: clip(paths.join(" | "), 120),
      stored: row.departmentId ?? "",
      now: mapped.departmentId,
      rule: mapped.reason ?? "none",
      familyKey: family.familyKey,
      familyName: clip(family.familyName, 80),
      variantLabel: clip(family.variant.label, 80),
    };
  });
  return { department: known.id, n: items.length, items };
}

const FAMILY_NOTE =
  "A family is the department, the normalized brand, and the product line (cookies, ice cream, cereal, chips). Flavor and variety are chips inside that tile. Pack count and size are the next step. Names with no shared product line stay separate. Coke flavors, including Diet, sit on the Coca-Cola family. groupedShare is the fraction of scanned masters that sit in a family with more than one size, pack, or flavor.";

/**
 * Inspect family grouping. Computes keys from stored names so it is accurate
 * before a backfill, and stays a single indexed scan of the master collection.
 */
export async function catalogFamilySample(options: {
  department?: string;
  query?: string;
  limit?: number;
  scan?: number;
}): Promise<
  | { error: string }
  | {
      department: string | null;
      query: string;
      catalogProducts: number;
      scanned: number;
      families: number;
      groupedFamilies: number;
      groupedProducts: number;
      groupedShare: number;
      complete: boolean;
      note: string;
      groups: ReturnType<typeof summarizeFamilyRows>["groups"];
    }
> {
  const department = options.department?.trim() ?? "";
  if (department && department !== "all" && !departmentById(department)) {
    return { error: `Unknown department "${department}".` };
  }
  const match: Record<string, unknown> = { status: { $ne: "discontinued" } };
  if (department && department !== "all") {
    match.departmentId = departmentById(department)?.id ?? department;
  }
  const tokens = (options.query ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1);
  if (tokens.length > 0) {
    match.$and = tokens.map((token) => {
      const pattern = new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      return { $or: [{ name: pattern }, { brand: pattern }] };
    });
  }
  const catalogProducts = await CatalogMaster.countDocuments(match);
  const requested = options.scan;
  const scanCap = requested == null ? 20_000 : Math.min(80_000, Math.max(1, Math.floor(requested)));
  const scan = Math.min(scanCap, catalogProducts);
  const rows = await CatalogMaster.find(match)
    .select("key name brand size departmentId")
    .limit(scan)
    .lean<Array<{ key?: string; name?: string; brand?: string; size?: string; departmentId?: string }>>();
  const summary = summarizeFamilyRows(rows, options.limit ?? 20);
  return {
    department: department && department !== "all" ? departmentById(department)?.id ?? department : null,
    query: tokens.join(" "),
    catalogProducts,
    ...summary,
    complete: scan >= catalogProducts,
    note: FAMILY_NOTE,
  };
}

/**
 * Read-only audit. Counts grocery-department products whose names look like
 * pet apparel, costumes, sweaters, dresses, toys, or decor.
 */
export async function catalogSuspicious(rawLimit: number): Promise<{
  suspicious: number;
  departments: Array<{ id: string; name: string; suspicious: number }>;
  items: Array<{ department: string; name: string; brand: string; paths: string; hint: string }>;
  note: string;
}> {
  const limit = Math.min(100, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 30));
  const grocery = DEPARTMENTS.filter((department) => !department.generalMerchandise);
  const pattern = SUSPICIOUS_NON_GROCERY_NAME.source;
  const match = {
    departmentId: { $in: grocery.map((department) => department.id) },
    status: { $ne: "discontinued" },
    name: { $regex: pattern, $options: "i" },
  };
  const [grouped, rows] = await Promise.all([
    CatalogMaster.aggregate<{ _id: string; count: number }>([
      { $match: match },
      { $group: { _id: "$departmentId", count: { $sum: 1 } } },
    ]),
    CatalogMaster.find(match)
      .sort({ departmentId: 1, name: 1 })
      .limit(limit)
      .select("name brand categoryPaths departmentId")
      .lean<Array<{ name?: string; brand?: string; categoryPaths?: string[]; departmentId?: string }>>(),
  ]);
  const counts = new Map(grouped.map((row) => [row._id, row.count]));
  const departments = grocery.map((department) => ({
    id: department.id,
    name: department.name,
    suspicious: counts.get(department.id) ?? 0,
  }));
  const items = rows.map((row) => ({
    department: row.departmentId ?? "",
    name: clip(row.name ?? "", 80),
    brand: clip(row.brand ?? "", 40),
    paths: clip((row.categoryPaths ?? []).join(" | "), 120),
    hint: suspiciousNonGroceryHint(row.name ?? "") ?? "",
  }));
  return {
    suspicious: departments.reduce((sum, row) => sum + row.suspicious, 0),
    departments,
    items,
    note: "Read-only. Counts are products still stored in a grocery department whose names look like pet apparel, costumes, sweaters, dresses, toys, or decor. Nothing is deleted.",
  };
}

/**
 * Top stored category paths inside Other, plus how many of those products
 * carry a Kroger id. Kroger sells groceries, so a Kroger id here is a miss.
 */
export async function catalogOtherBreakdown(rawLimit = 100): Promise<{
  department: "other";
  products: number;
  withKrogerId: number;
  paths: Array<{ path: string; count: number; examples: string[] }>;
  note: string;
}> {
  const limit = Math.min(100, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 100));
  const match = { departmentId: "other", status: { $ne: "discontinued" } };
  const [products, withKrogerId, grouped] = await Promise.all([
    CatalogMaster.countDocuments(match),
    CatalogMaster.countDocuments({ ...match, krogerProductId: { $type: "string", $gt: "" } }),
    CatalogMaster.aggregate<{ _id: string; count: number; examples: string[] }>([
      { $match: match },
      {
        $project: {
          name: 1,
          path: {
            $cond: [
              { $gt: [{ $size: { $ifNull: ["$categoryPaths", []] } }, 0] },
              "$categoryPaths",
              ["(none)"],
            ],
          },
        },
      },
      { $unwind: "$path" },
      {
        $group: {
          _id: "$path",
          count: { $sum: 1 },
          examples: { $topN: { n: 3, sortBy: { name: 1 }, output: "$name" } },
        },
      },
      { $sort: { count: -1, _id: 1 } },
      { $limit: limit },
    ]),
  ]);
  return {
    department: "other",
    products,
    withKrogerId,
    paths: grouped.map((row) => ({
      path: row._id || "(none)",
      count: row.count,
      examples: (row.examples ?? []).map((name) => clip(String(name ?? ""), 80)),
    })),
    note: "Paths are the stored Walmart categoryPath or Kroger categories on products currently in Other. withKrogerId counts products, not paths. A Kroger id in Other is almost certainly mis-sorted. Nothing is deleted.",
  };
}

type KeyRow = { name?: string; upc?: string; key?: string; walmartItemId?: string; krogerProductId?: string };

function keySample(row: KeyRow): { name: string; key: string; upc: string; krogerId: string; walmartUpc: string; stores: string } {
  const source = row.upc || row.key || "";
  return {
    name: clip(row.name ?? "", 60),
    key: row.key ?? "",
    upc: row.upc ?? "",
    krogerId: krogerProductIdForLookup(source) ?? "",
    walmartUpc: walmartUpcForLookup(source) ?? "",
    stores: storesOf(row),
  };
}

async function sampleMasters(match: Record<string, unknown>, limit: number): Promise<KeyRow[]> {
  return CatalogMaster.aggregate<KeyRow>([
    { $match: match },
    { $sample: { size: limit } },
    { $project: { name: 1, upc: 1, key: 1, walmartItemId: 1, krogerProductId: 1 } },
  ]);
}

function presentPick(pick: LookupPick) {
  return {
    key: pick.key,
    name: pick.name,
    code: pick.code,
    variants: pick.codes,
    variantIndex: pick.variantIndex,
    priority: pick.priority,
  };
}

/**
 * The next lookup batch, without calling Walmart or Kroger and without
 * marking any master tried.
 */
export async function catalogMatchQueue(now = new Date()) {
  const config = ingestConfig();
  const calls = lookupCallsForTick(config.batchCalls, config.matchLookupShare);
  const progress = await matchProgress(now);
  const [walmart, kroger] = await Promise.all([
    nextWalmartLookups(now, calls * config.walmartLookupBatch, { dryRun: true }),
    nextKrogerLookups(now, calls * KROGER_PRODUCT_ID_BATCH, { dryRun: true }),
  ]);
  return {
    dryRun: true as const,
    callsPerTick: calls,
    ...progress,
    note: "Dry run. No retailer call is made and no master is marked.",
    walmart: walmart.map(presentPick),
    kroger: kroger.map(presentPick),
  };
}

/** A few normalized keys from each side, so production can confirm they line up. */
export async function catalogMatchSample(): Promise<{
  merged: number;
  walmartLookups: number;
  krogerLookups: number;
  note: string;
  krogerOnly: ReturnType<typeof keySample>[];
  walmartUpc: ReturnType<typeof keySample>[];
  both: ReturnType<typeof keySample>[];
}> {
  const notLocal = { key: { $not: { $regex: "^local:" } } };
  const has = (field: string) => ({ [field]: { $type: "string", $gt: "" } });
  const missing = (field: string) => ({ $or: [{ [field]: { $exists: false } }, { [field]: null }, { [field]: "" }] });
  const [krogerOnly, walmartUpc, both, merged, walmartLookups, krogerLookups] = await Promise.all([
    sampleMasters({ ...notLocal, ...has("krogerProductId"), ...missing("walmartItemId") }, 3),
    sampleMasters({ ...notLocal, ...has("walmartItemId"), ...missing("krogerProductId") }, 3),
    sampleMasters({ ...notLocal, ...has("walmartItemId"), ...has("krogerProductId") }, 3),
    CatalogMaster.countDocuments({ ...notLocal, ...has("walmartItemId"), ...has("krogerProductId") }),
    CatalogMaster.countDocuments({ matchWalmartAt: { $type: "date" } }),
    CatalogMaster.countDocuments({ matchKrogerAt: { $type: "date" } }),
  ]);
  return {
    merged,
    walmartLookups,
    krogerLookups,
    note: "krogerId is the 13-digit Kroger form. walmartUpc is 12-digit UPC-A with the check digit. The same product should share key.",
    krogerOnly: krogerOnly.map(keySample),
    walmartUpc: walmartUpc.map(keySample),
    both: both.map(keySample),
  };
}
