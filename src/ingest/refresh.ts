import { itemIsWatched } from "../alerts/compare";
import { PriceWatch } from "../alerts/models";
import { SavedList } from "../auth/models";
import { mapToDepartment } from "../catalog/departments";
import { krogerPluProductId, krogerWireId, upcKey, walmartUpcForLookup } from "../catalog/normalize";
import { SharedList } from "../models/SharedList";
import { utcDay } from "./budget";
import { staleRatioOf } from "./config";
import { CATALOG_DEMAND_DAYS } from "./demand";
import { KROGER_PRODUCT_ID_BATCH } from "./krogerBatch";
import { CatalogDemand, CatalogMaster, CatalogOffer, CatalogRefreshDay } from "./models";
import { REFRESH_MAX_MISSES, WALMART_LOOKUP_IDS_MAX, walmartItemIdForLookup } from "./walmartRefreshBatch";

export { REFRESH_MAX_MISSES };

/** A miss waits a day so the same dead offer does not spend the budget again. */
export const REFRESH_RETRY_MS = 24 * 60 * 60 * 1000;

export type RefreshPriority = "list" | "shared" | "popular" | "watch" | "search" | "merged" | "catalog";

/** Demand rows at or above this many hits are refreshed before watches and one-off searches. */
export const POPULAR_DEMAND_HITS = 3;

export type RefreshPick = {
  offerId: string;
  productKey: string;
  storeName: string;
  name: string;
  code: string;
  /** Numeric Walmart item id when the master has one. Sent on `ids`, not `upc`. */
  itemId?: string;
  locationId: string;
  priority: RefreshPriority;
};

type OfferRow = {
  _id: unknown;
  productKey: string;
  storeName: string;
  locationId?: string;
  lastSeenAt?: Date;
};

type MasterRow = {
  key: string;
  name: string;
  upc?: string;
  krogerProductId?: string;
  walmartItemId?: string;
  departmentId?: string;
  categoryPaths?: string[];
  outOfScope?: boolean;
};

type PriorityKeys = {
  list: string[];
  shared: string[];
  popular: string[];
  watch: string[];
  search: string[];
  merged: string[];
};

function addKey(bucket: Set<string>, value: string | undefined): void {
  const raw = value?.trim() ?? "";
  if (!raw || raw.startsWith("local:")) {
    return;
  }
  bucket.add(raw);
  const digits = raw.startsWith("upc:") ? raw.slice(4) : raw;
  const key = upcKey(digits);
  if (key) {
    bucket.add(key);
  }
}

/** Saved-list and usuals ids. Skip free-text slot names so they do not crowd the query. */
function addCatalogId(bucket: Set<string>, value: unknown): void {
  if (typeof value !== "string") {
    return;
  }
  const raw = value.trim();
  if (!raw || raw.length > 80 || raw.startsWith("local:")) {
    return;
  }
  if (!(raw.startsWith("upc:") || raw.includes(":") || /^\d{6,14}$/.test(raw))) {
    return;
  }
  addKey(bucket, raw);
}

function collectCatalogIds(value: unknown, into: Set<string>, depth = 0): void {
  if (!value || typeof value !== "object" || depth > 8) {
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value) {
      collectCatalogIds(entry, into, depth + 1);
    }
    return;
  }
  const row = value as Record<string, unknown>;
  if (row.cleared === true) {
    return;
  }
  addCatalogId(into, row.catalogId);
  for (const child of Object.values(row)) {
    if (child && typeof child === "object") {
      collectCatalogIds(child, into, depth + 1);
    }
  }
}

/**
 * The Kroger id refresh puts on `filter.productId`.
 * A stored 13-digit Kroger id is sent as Kroger returned it. Rewriting that
 * id through `KROGER_LOOKUP_FORMAT` is what made refresh miss. A produce PLU
 * is the padded PLU. Anything else uses the configured wire shape.
 */
export function krogerRefreshCode(master: {
  krogerProductId?: string | null;
  upc?: string | null;
  key?: string | null;
}): string | null {
  const stored = master.krogerProductId?.replace(/\D/g, "") ?? "";
  if (/^\d{13}$/.test(stored)) return stored;
  const pluId = krogerPluProductId(master.krogerProductId) || krogerPluProductId(master.upc || master.key);
  if (pluId) return pluId;
  return krogerWireId(master.krogerProductId) || krogerWireId(master.upc || master.key);
}

function lookupCode(storeName: string, master: MasterRow): string | null {
  if (storeName === "Kroger") {
    return krogerRefreshCode(master);
  }
  return walmartUpcForLookup(master.upc || master.key);
}

async function loadPriority(now: Date): Promise<PriorityKeys> {
  const since = new Date(now.getTime() - CATALOG_DEMAND_DAYS * 86_400_000);
  const [demand, lists, watches, merged, saved] = await Promise.all([
    CatalogDemand.find({ lastSeenAt: { $gte: since } })
      .sort({ hits: -1, lastSeenAt: -1 })
      .limit(120)
      .select("kind upcKey text hits")
      .lean<Array<{ kind?: string; upcKey?: string; text?: string; hits?: number }>>(),
    SharedList.find({ revokedAt: null })
      .sort({ updatedAt: -1 })
      .limit(80)
      .select("items")
      .lean<Array<{ items?: Array<{ catalogId?: string; deleted?: boolean }> }>>(),
    PriceWatch.find({ $or: [{ enabled: true }, { "items.watch": "on" }] })
      .limit(80)
      .select("enabled items")
      .lean<Array<{ enabled?: boolean; items?: Array<{ productKey?: string; watch?: "inherit" | "on" | "off" }> }>>(),
    CatalogMaster.find({
      walmartItemId: { $type: "string", $gt: "" },
      krogerProductId: { $type: "string", $gt: "" },
    })
      .select("key")
      .limit(2000)
      .lean<Array<{ key: string }>>(),
    SavedList.find()
      .sort({ updatedAt: -1 })
      .limit(80)
      .select("items starterBook")
      .lean<Array<{ items?: Array<{ id?: string; itemId?: string }>; starterBook?: unknown }>>(),
  ]);
  const list = new Set<string>();
  const shared = new Set<string>();
  const popular = new Set<string>();
  const watch = new Set<string>();
  const search = new Set<string>();
  const phrases: string[] = [];
  for (const row of demand) {
    const bucket = row.kind === "list" ? list : search;
    addKey(bucket, row.upcKey);
    if ((row.hits ?? 0) >= POPULAR_DEMAND_HITS) {
      addKey(popular, row.upcKey);
    }
    if (row.kind === "search" && row.text && !row.text.startsWith("upc:") && phrases.length < 5) {
      phrases.push(row.text);
    }
  }
  for (const listRow of lists) {
    for (const item of listRow.items ?? []) {
      if (item.deleted) {
        continue;
      }
      addKey(shared, item.catalogId);
    }
  }
  for (const savedRow of saved) {
    for (const item of savedRow.items ?? []) {
      addCatalogId(list, item.id);
      addCatalogId(list, item.itemId);
    }
    collectCatalogIds(savedRow.starterBook, list);
  }
  for (const row of watches) {
    for (const item of row.items ?? []) {
      if (!itemIsWatched(Boolean(row.enabled), item.watch ?? "inherit")) {
        continue;
      }
      addKey(watch, item.productKey);
    }
  }
  if (phrases.length > 0) {
    const named = await CatalogMaster.find({
      $or: phrases.map((phrase) => ({ name: { $regex: phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } })),
      status: { $ne: "discontinued" },
    })
      .select("key")
      .limit(30)
      .lean<Array<{ key: string }>>();
    for (const row of named) {
      search.add(row.key);
    }
  }
  return {
    list: [...list],
    shared: [...shared],
    popular: [...popular],
    watch: [...watch],
    search: [...search],
    merged: merged.map((row) => row.key),
  };
}

async function staleOffers(storeName: string, now: Date, limit: number, keys?: string[]): Promise<OfferRow[]> {
  if (keys && keys.length === 0) {
    return [];
  }
  const cutoff = new Date(now.getTime() - REFRESH_RETRY_MS);
  return CatalogOffer.find({
    storeName,
    status: "stale",
    outOfScope: { $ne: true },
    refreshExcluded: { $ne: true },
    ...(keys ? { productKey: { $in: keys.slice(0, 500) } } : {}),
    $or: [
      { refreshAttemptAt: { $exists: false } },
      { refreshAttemptAt: null },
      { refreshAttemptAt: { $lte: cutoff } },
    ],
  })
    .sort({ lastSeenAt: 1 })
    .limit(limit)
    .select("productKey storeName locationId lastSeenAt")
    .lean<OfferRow[]>();
}

function refreshIdCap(storeName: "Walmart" | "Kroger"): number {
  return storeName === "Kroger" ? KROGER_PRODUCT_ID_BATCH : WALMART_LOOKUP_IDS_MAX;
}

/**
 * Stale offers for one store, skipping general merchandise marked
 * refreshExcluded. A stale offer the rules mark excluded (auto, RV,
 * outdoor, and the rest of non-grocery) is flagged refreshExcluded here so
 * the next pass does not spend a call on it. Saved lists and shared lists come first, then popular
 * items, price watches, recent searches, merged products, and the oldest
 * stale offer. Saved lists and usuals (starter-book favorites) share the
 * list tier, and each tier is the stalest offer first. Kroger may return 50
 * ids. Walmart stays at 20.
 */
export async function nextRefreshPicks(
  storeName: "Walmart" | "Kroger",
  now: Date,
  limit: number,
  options?: { scan?: number }
): Promise<RefreshPick[]> {
  const cap = refreshIdCap(storeName);
  const requested = Math.max(0, Math.floor(limit));
  const scan = Math.max(requested, Math.floor(options?.scan ?? 0));
  const want = options?.scan ? Math.min(Math.max(cap, scan), scan) : Math.min(cap, requested);
  if (want === 0) {
    return [];
  }
  const priority = await loadPriority(now);
  const tiers: Array<{ priority: RefreshPriority; keys?: string[] }> = [
    { priority: "list", keys: priority.list },
    { priority: "shared", keys: priority.shared },
    { priority: "popular", keys: priority.popular },
    { priority: "watch", keys: priority.watch },
    { priority: "search", keys: priority.search },
    { priority: "merged", keys: priority.merged },
    { priority: "catalog" },
  ];
  const chosen: RefreshPick[] = [];
  const seen = new Set<string>();
  const skipIds: unknown[] = [];
  const excludeIds: unknown[] = [];
  const flushSkips = async () => {
    if (skipIds.length > 0) {
      await CatalogOffer.updateMany({ _id: { $in: skipIds } }, { $set: { refreshAttemptAt: now } });
      skipIds.length = 0;
    }
    if (excludeIds.length > 0) {
      await CatalogOffer.updateMany(
        { _id: { $in: excludeIds } },
        { $set: { refreshAttemptAt: now, refreshExcluded: true } }
      );
      excludeIds.length = 0;
    }
  };
  for (const tier of tiers) {
    let guard = 0;
    while (chosen.length < want && guard < 40) {
      guard += 1;
      const keys = tier.keys?.filter((key) => !seen.has(key));
      if (tier.keys && (!keys || keys.length === 0)) {
        break;
      }
      const offers = await staleOffers(storeName, now, Math.max(want - chosen.length, 1) + 6, keys);
      if (offers.length === 0 || offers.every((offer) => seen.has(offer.productKey))) {
        break;
      }
      const masters = await CatalogMaster.find({ key: { $in: offers.map((offer) => offer.productKey) } })
        .select("key name upc krogerProductId walmartItemId categoryPaths departmentId outOfScope")
        .lean<MasterRow[]>();
      const byKey = new Map(masters.map((master) => [master.key, master]));
      for (const offer of offers) {
        if (chosen.length >= want) {
          break;
        }
        if (seen.has(offer.productKey)) {
          continue;
        }
        seen.add(offer.productKey);
        const master = byKey.get(offer.productKey);
        const code = master ? lookupCode(storeName, master) : null;
        const itemId = storeName === "Walmart" ? walmartItemIdForLookup(master?.walmartItemId) : null;
        const mapped = master ? mapToDepartment(master.categoryPaths, master.name) : null;
        const storedGrocery = Boolean(master?.departmentId && master.departmentId !== "other");
        const nongrocery = Boolean(
          master &&
            (master.outOfScope === true ||
              (mapped &&
                (mapped.signal === "excluded" ||
                  (!storedGrocery && (mapped.generalMerchandise === true || mapped.departmentId === "other")))))
        );
        if (!master || (!code && !itemId) || nongrocery) {
          if (nongrocery) {
            excludeIds.push(offer._id);
          } else {
            skipIds.push(offer._id);
          }
          continue;
        }
        chosen.push({
          offerId: String(offer._id),
          productKey: offer.productKey,
          storeName,
          name: master.name,
          code: code ?? "",
          ...(itemId ? { itemId } : {}),
          locationId: offer.locationId ?? "",
          priority: tier.priority,
        });
      }
      await flushSkips();
    }
  }
  return chosen;
}

async function recordRefreshStats(
  storeName: string,
  now: Date,
  stats: { refreshed: number; calls: number; attempted: number }
): Promise<void> {
  const refreshed = Math.max(0, Math.floor(stats.refreshed));
  const calls = Math.max(0, Math.floor(stats.calls));
  const attempted = Math.max(0, Math.floor(stats.attempted));
  if (!storeName || (refreshed === 0 && calls === 0 && attempted === 0)) {
    return;
  }
  const kroger = storeName.toLowerCase() === "kroger";
  const inc: Record<string, number> = {};
  if (refreshed > 0) {
    inc[kroger ? "kroger" : "walmart"] = refreshed;
  }
  if (calls > 0) {
    inc[kroger ? "krogerCalls" : "walmartCalls"] = calls;
  }
  if (attempted > 0) {
    inc[kroger ? "krogerAttempted" : "walmartAttempted"] = attempted;
  }
  const day = utcDay(now);
  await CatalogRefreshDay.updateOne({ day }, { $inc: inc, $setOnInsert: { day } }, { upsert: true });
}

/**
 * A successful response omitted these ids. One miss waits a day. After
 * {@link REFRESH_MAX_MISSES} the offer is out of stock and leaves the queue,
 * so a dead id cannot spend a call every day.
 */
async function markRefreshMissing(offerIds: string[], now: Date): Promise<void> {
  if (offerIds.length === 0) {
    return;
  }
  const rows = await CatalogOffer.find({ _id: { $in: offerIds } })
    .select("refreshMisses")
    .lean<Array<{ _id: unknown; refreshMisses?: number }>>();
  for (const row of rows) {
    const misses = (row.refreshMisses ?? 0) + 1;
    const confirmed = misses >= REFRESH_MAX_MISSES;
    await CatalogOffer.updateOne(
      { _id: row._id },
      {
        $set: {
          refreshAttemptAt: now,
          refreshMisses: misses,
          ...(confirmed ? { availability: "out_of_stock" as const, refreshExcluded: true } : {}),
        },
      }
    );
  }
}

/**
 * Apply one refresh call. Priced rows were upserted by the caller. Unavailable
 * rows came back without a price. Missing rows were not in the response.
 * `calls` is 1 for the HTTP request, including a batch.
 */
export async function settleRefreshOutcome(input: {
  storeName: "Walmart" | "Kroger";
  now: Date;
  priced: RefreshPick[];
  unavailable: RefreshPick[];
  missing: RefreshPick[];
  refreshedOffers: number;
  calls: number;
}): Promise<void> {
  if (input.priced.length > 0) {
    await CatalogOffer.updateMany(
      { _id: { $in: input.priced.map((pick) => pick.offerId) } },
      { $set: { refreshAttemptAt: input.now, refreshMisses: 0 } }
    );
  }
  if (input.unavailable.length > 0) {
    await CatalogOffer.updateMany(
      { _id: { $in: input.unavailable.map((pick) => pick.offerId) } },
      { $set: { refreshAttemptAt: input.now, availability: "out_of_stock", refreshMisses: 0 } }
    );
  }
  await markRefreshMissing(
    input.missing.map((pick) => pick.offerId),
    input.now
  );
  await recordRefreshStats(input.storeName, input.now, {
    refreshed: input.refreshedOffers,
    calls: input.calls,
    attempted: input.priced.length + input.unavailable.length + input.missing.length,
  });
}

/**
 * The products call failed and its budget charge was returned. Remember the
 * attempt so the same offer is not sent again until the refresh cooldown.
 * This does not count as a refreshed price.
 */
export async function holdRefresh(picks: RefreshPick[], now: Date): Promise<void> {
  if (picks.length === 0) {
    return;
  }
  await CatalogOffer.updateMany(
    { _id: { $in: picks.map((pick) => pick.offerId) } },
    { $set: { refreshAttemptAt: now } }
  );
}

/** Remember the attempt and add successful price writes to today's count. One call, even when several offers were attempted. */
export async function finishRefresh(picks: RefreshPick[], now: Date, refreshedOffers: number): Promise<void> {
  if (picks.length > 0) {
    await CatalogOffer.updateMany(
      { _id: { $in: picks.map((pick) => pick.offerId) } },
      refreshedOffers > 0
        ? { $set: { refreshAttemptAt: now, refreshMisses: 0 } }
        : { $set: { refreshAttemptAt: now } }
    );
  }
  await recordRefreshStats(picks[0]?.storeName ?? "", now, {
    refreshed: refreshedOffers,
    calls: picks.length > 0 ? 1 : 0,
    attempted: picks.length,
  });
}

/** Stale offers divided by offers that are still on the shelf (not discontinued). */
export async function loadStaleRatio(): Promise<number> {
  const [stale, shelf] = await Promise.all([
    CatalogOffer.countDocuments({ status: "stale" }),
    CatalogOffer.countDocuments({ status: { $ne: "discontinued" } }),
  ]);
  return staleRatioOf(stale, shelf);
}

export async function refreshQueueSize(now = new Date()): Promise<{ walmart: number; kroger: number }> {
  const cutoff = new Date(now.getTime() - REFRESH_RETRY_MS);
  const waiting = {
    status: "stale" as const,
    outOfScope: { $ne: true },
    refreshExcluded: { $ne: true },
    $or: [
      { refreshAttemptAt: { $exists: false } },
      { refreshAttemptAt: null },
      { refreshAttemptAt: { $lte: cutoff } },
    ],
  };
  const [walmart, kroger] = await Promise.all([
    CatalogOffer.countDocuments({ ...waiting, storeName: "Walmart" }),
    CatalogOffer.countDocuments({ ...waiting, storeName: "Kroger" }),
  ]);
  return { walmart, kroger };
}

export type RefreshActivity = {
  refreshed: { walmart: number; kroger: number };
  calls: { walmart: number; kroger: number };
  attempted: { walmart: number; kroger: number };
};

export async function refreshActivityToday(now = new Date()): Promise<RefreshActivity> {
  const row = await CatalogRefreshDay.findOne({ day: utcDay(now) }).lean<{
    walmart?: number;
    kroger?: number;
    walmartCalls?: number;
    krogerCalls?: number;
    walmartAttempted?: number;
    krogerAttempted?: number;
  } | null>();
  return {
    refreshed: { walmart: row?.walmart ?? 0, kroger: row?.kroger ?? 0 },
    calls: { walmart: row?.walmartCalls ?? 0, kroger: row?.krogerCalls ?? 0 },
    attempted: { walmart: row?.walmartAttempted ?? 0, kroger: row?.krogerAttempted ?? 0 },
  };
}

export async function refreshedToday(now = new Date()): Promise<{ walmart: number; kroger: number }> {
  return (await refreshActivityToday(now)).refreshed;
}
