import { SavedList, type RemovedItem, type SavedListItem } from "./models";
import { mergeStarterBooks, parseStarterBook, type StarterBook } from "./starterBook";
import { mergeTasteProfiles, parseTasteProfile, type TasteProfile } from "./tasteProfile";

export type { RemovedItem, SavedListItem };

const MAX_ITEMS = 100;
const MAX_NAME = 120;
const MAX_COUPONS = 40;
const COUPON_DAY = /^\d{4}-\d{2}-\d{2}$/;
const COUPON_ID = /^[A-Za-z0-9:_-]{1,80}$/;

export type SavedCoupon = {
  id: string;
  storeName: string;
  lineId: string;
  itemName: string;
  kind: "dollars" | "percent";
  amount: number;
  expiresOn?: string;
};

export type SavedListWrite = {
  listId: string;
  listName: string;
  zip: string;
  alertsEnabled: boolean;
  items: SavedListItem[];
  removed: RemovedItem[];
  baseRevision: number | null;
  /** Absent means "leave the stored coupons alone." An array replaces them. */
  coupons?: SavedCoupon[];
  /** Absent means "leave stored favorites and My lists alone." Present merges by time. */
  starterBook?: StarterBook;
  /** Absent means "leave the stored taste profile alone." Present merges by time. */
  tasteProfile?: TasteProfile;
  /** Absent means "leave stored trip receipts alone." Present replaces them. */
  pastTrips?: PastTrip[];
};

export type PastTripItem = { name: string; quantity: number; priceCents?: number; upc?: string };
export type PastTripStore = { storeName: string; totalCents: number; items: PastTripItem[] };
export type PastTripProof = {
  matchedLines: number;
  plannedSubtotalCents: number;
  paidSubtotalCents: number;
  varianceCents: number;
  unmatchedNote: string;
};
export type PastTrip = {
  id: string;
  at: number;
  totalCents: number;
  savedCents: number;
  stores: PastTripStore[];
  proof?: PastTripProof;
};

export type PublicSavedList = {
  listId: string;
  listName: string;
  zip: string;
  alertsEnabled: boolean;
  items: SavedListItem[];
  coupons: SavedCoupon[];
  starterBook?: StarterBook;
  tasteProfile?: TasteProfile;
  pastTrips?: PastTrip[];
  revision: number;
  updatedAt: string | null;
};

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function itemIdOf(row: { id?: string; itemId?: string }): string {
  return row.itemId || row.id || "";
}

export function parseSavedItem(value: unknown): SavedListItem | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = cleanText(row.id || row.itemId, 400);
  const name = cleanText(row.name, MAX_NAME);
  if (!id || !name) return null;
  const quantity = typeof row.quantity === "number" && Number.isFinite(row.quantity) ? Math.min(99, Math.max(1, Math.floor(row.quantity))) : 1;
  const watch = row.watch === "on" || row.watch === "off" ? row.watch : "inherit";
  const writtenAt = typeof row.writtenAt === "number" && Number.isFinite(row.writtenAt) ? row.writtenAt : 0;
  const baseline = typeof row.baselinePrice === "number" && row.baselinePrice > 0 ? row.baselinePrice : undefined;
  const target = typeof row.targetPrice === "number" && row.targetPrice > 0 ? row.targetPrice : undefined;
  const item: SavedListItem = {
    id,
    name,
    brand: cleanText(row.brand, 80),
    sizeLabel: cleanText(row.sizeLabel, 80),
    quantity,
    checked: row.checked === true,
    writtenAt,
    baselineStore: cleanText(row.baselineStore, 80),
    watch,
  };
  const itemId = cleanText(row.itemId, 400);
  if (itemId) item.itemId = itemId;
  const addedBy = cleanText(row.addedBy, 40);
  const checkedBy = cleanText(row.checkedBy, 40);
  if (addedBy) item.addedBy = addedBy;
  if (checkedBy) item.checkedBy = checkedBy;
  if (baseline != null) item.baselinePrice = baseline;
  if (target != null) item.targetPrice = target;
  return item;
}

export function parseSavedCoupon(value: unknown): SavedCoupon | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = cleanText(row.id, 80);
  const storeName = cleanText(row.storeName, 80);
  const lineId = cleanText(row.lineId, 80).replace(/\s+/g, " ");
  const itemName = cleanText(row.itemName, MAX_NAME);
  const kind = row.kind === "percent" ? "percent" : row.kind === "dollars" ? "dollars" : "";
  const amount = typeof row.amount === "number" && Number.isFinite(row.amount) ? Math.round(row.amount * 100) / 100 : 0;
  if (!COUPON_ID.test(id) || !storeName || !lineId || /[\u0000-\u001f<>]/.test(lineId) || !itemName || !kind || !(amount > 0)) return null;
  if (kind === "percent" && amount > 100) return null;
  if (kind === "dollars" && amount > 500) return null;
  const expiresOn = typeof row.expiresOn === "string" && COUPON_DAY.test(row.expiresOn) ? row.expiresOn : "";
  return {
    id,
    storeName,
    lineId,
    itemName,
    kind,
    amount,
    ...(expiresOn ? { expiresOn } : {}),
  };
}

function parseTripProof(value: unknown): PastTripProof | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Record<string, unknown>;
  const matchedLines = typeof row.matchedLines === "number" && Number.isFinite(row.matchedLines) ? Math.max(0, Math.floor(row.matchedLines)) : 0;
  const plannedSubtotalCents = typeof row.plannedSubtotalCents === "number" && Number.isFinite(row.plannedSubtotalCents) ? Math.round(row.plannedSubtotalCents) : 0;
  const paidSubtotalCents = typeof row.paidSubtotalCents === "number" && Number.isFinite(row.paidSubtotalCents) ? Math.round(row.paidSubtotalCents) : 0;
  const varianceCents =
    typeof row.varianceCents === "number" && Number.isFinite(row.varianceCents)
      ? Math.round(row.varianceCents)
      : paidSubtotalCents - plannedSubtotalCents;
  const unmatchedNote = cleanText(row.unmatchedNote, 240);
  if (!(matchedLines > 0) && !unmatchedNote && !(plannedSubtotalCents > 0) && !(paidSubtotalCents > 0)) return undefined;
  return { matchedLines, plannedSubtotalCents, paidSubtotalCents, varianceCents, unmatchedNote };
}

export function parsePastTrips(value: unknown): PastTrip[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value)) return [];
  const trips: PastTrip[] = [];
  for (const entry of value.slice(0, 24)) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const id = cleanText(row.id, 40);
    const at = typeof row.at === "number" && Number.isFinite(row.at) ? Math.floor(row.at) : 0;
    if (!id || at <= 0) continue;
    const stores: PastTripStore[] = [];
    if (Array.isArray(row.stores)) {
      for (const storeEntry of row.stores.slice(0, 8)) {
        if (!storeEntry || typeof storeEntry !== "object") continue;
        const store = storeEntry as Record<string, unknown>;
        const storeName = cleanText(store.storeName, 40);
        if (!storeName) continue;
        const items: PastTripItem[] = [];
        if (Array.isArray(store.items)) {
          for (const itemEntry of store.items.slice(0, 80)) {
            if (!itemEntry || typeof itemEntry !== "object") continue;
            const item = itemEntry as Record<string, unknown>;
            const name = cleanText(item.name, 80);
            if (!name) continue;
            const quantity = typeof item.quantity === "number" && item.quantity > 0 ? Math.min(99, Math.floor(item.quantity)) : 1;
            const next: PastTripItem = { name, quantity };
            if (typeof item.priceCents === "number" && Number.isFinite(item.priceCents) && item.priceCents >= 0) {
              next.priceCents = Math.round(item.priceCents);
            }
            const upc = typeof item.upc === "string" ? item.upc.replace(/\D/g, "").slice(0, 14) : "";
            if (upc.length >= 8) next.upc = upc;
            items.push(next);
          }
        }
        const totalCents = typeof store.totalCents === "number" && store.totalCents > 0 ? Math.round(store.totalCents) : 0;
        stores.push({ storeName, totalCents, items });
      }
    }
    const totalCents = typeof row.totalCents === "number" && row.totalCents > 0 ? Math.round(row.totalCents) : stores.reduce((sum, store) => sum + store.totalCents, 0);
    const savedCents = typeof row.savedCents === "number" && row.savedCents > 0 ? Math.round(row.savedCents) : 0;
    if (!stores.length && !(totalCents > 0)) continue;
    const proof = parseTripProof(row.proof);
    trips.push(proof ? { id, at, totalCents, savedCents, stores, proof } : { id, at, totalCents, savedCents, stores });
  }
  return trips;
}

export function parseSavedCoupons(value: unknown): SavedCoupon[] | { error: string } | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value) || value.length > MAX_COUPONS) {
    return { error: "coupons must be a list of at most 40 coupons." };
  }
  const coupons: SavedCoupon[] = [];
  for (const entry of value) {
    const coupon = parseSavedCoupon(entry);
    if (!coupon) return { error: "Each coupon needs an item, a store, and an amount off." };
    coupons.push(coupon);
  }
  return coupons;
}

export function parseSavedListWrite(body: unknown): SavedListWrite | { error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Send the saved list as a JSON object." };
  }
  const row = body as Record<string, unknown>;
  const listId = cleanText(row.listId, 80);
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(listId)) {
    return { error: "listId must be 8–80 letters, numbers, dashes, or underscores." };
  }
  if (!Array.isArray(row.items) || row.items.length > MAX_ITEMS) {
    return { error: "items must be a list of at most 100 products." };
  }
  const items: SavedListItem[] = [];
  for (const entry of row.items) {
    const item = parseSavedItem(entry);
    if (!item) return { error: "Each item needs an id and a name." };
    items.push(item);
  }
  const removed: RemovedItem[] = [];
  if (row.removed != null) {
    if (!Array.isArray(row.removed) || row.removed.length > MAX_ITEMS) {
      return { error: "removed must be a list of ids." };
    }
    for (const entry of row.removed) {
      if (!entry || typeof entry !== "object") return { error: "removed must be a list of ids." };
      const removedRow = entry as Record<string, unknown>;
      const id = cleanText(removedRow.id, 400);
      const writtenAt = typeof removedRow.writtenAt === "number" ? removedRow.writtenAt : 0;
      if (!id) return { error: "removed must be a list of ids." };
      removed.push({ id, writtenAt });
    }
  }
  const baseRevision =
    row.baseRevision == null ? null : typeof row.baseRevision === "number" && Number.isInteger(row.baseRevision) ? row.baseRevision : NaN;
  if (typeof baseRevision === "number" && Number.isNaN(baseRevision)) {
    return { error: "baseRevision must be the revision you last saved." };
  }
  const zip = cleanText(row.zip, 10);
  const coupons = parseSavedCoupons(row.coupons);
  if (coupons && "error" in coupons) return coupons;
  const starterBook = parseStarterBook(row.starterBook);
  if (starterBook && "error" in starterBook) return starterBook;
  const tasteProfile = parseTasteProfile(row.tasteProfile);
  if (tasteProfile && "error" in tasteProfile) return tasteProfile;
  const pastTrips = parsePastTrips(row.pastTrips);
  return {
    listId,
    listName: cleanText(row.listName, 80) || "My list",
    zip: /^\d{5}/.test(zip) ? zip.slice(0, 5) : "",
    alertsEnabled: row.alertsEnabled === true,
    items,
    removed,
    baseRevision,
    ...(coupons ? { coupons } : {}),
    ...(starterBook ? { starterBook } : {}),
    ...(tasteProfile ? { tasteProfile } : {}),
    ...(pastTrips ? { pastTrips } : {}),
  };
}

/**
 * Matching revision: the caller's list replaces the saved one.
 * An older revision keeps both sides. The later write of an item wins.
 * A removal wins when its time is at least the item's write time.
 */
export function mergeSavedItems(
  base: readonly SavedListItem[],
  incoming: readonly SavedListItem[],
  removed: readonly RemovedItem[],
  replace: boolean
): SavedListItem[] {
  const map = new Map<string, SavedListItem>();
  if (!replace) {
    for (const item of base) map.set(itemIdOf(item), item);
  }
  for (const item of incoming) {
    const key = itemIdOf(item);
    const existing = map.get(key);
    if (!existing || item.writtenAt >= existing.writtenAt) map.set(key, item);
  }
  for (const entry of removed) {
    const key = entry.id;
    const existing = map.get(key);
    if (!existing || entry.writtenAt >= existing.writtenAt) map.delete(key);
  }
  return [...map.values()].slice(0, MAX_ITEMS);
}

export function toPublicSavedList(doc: {
  listId: string;
  listName?: string;
  zip?: string;
  alertsEnabled?: boolean;
  items?: SavedListItem[];
  coupons?: SavedCoupon[];
  starterBook?: unknown;
  tasteProfile?: unknown;
  pastTrips?: unknown;
  revision: number;
  updatedAt?: Date;
}): PublicSavedList {
  const starterBook = parseStarterBook(doc.starterBook);
  const tasteProfile = parseTasteProfile(doc.tasteProfile);
  const pastTrips = parsePastTrips(doc.pastTrips);
  return {
    listId: doc.listId,
    listName: doc.listName || "My list",
    zip: doc.zip || "",
    alertsEnabled: doc.alertsEnabled === true,
    items: Array.isArray(doc.items) ? doc.items : [],
    coupons: Array.isArray(doc.coupons) ? doc.coupons.map(parseSavedCoupon).filter((coupon): coupon is SavedCoupon => Boolean(coupon)) : [],
    ...(starterBook && !("error" in starterBook) ? { starterBook } : {}),
    ...(tasteProfile && !("error" in tasteProfile) ? { tasteProfile } : {}),
    ...(pastTrips?.length ? { pastTrips } : {}),
    revision: doc.revision,
    updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
  };
}

export async function readSavedList(accountId: string): Promise<PublicSavedList | null> {
  const doc = await SavedList.findOne({ accountId }).lean();
  if (!doc) return null;
  return toPublicSavedList(doc as unknown as Parameters<typeof toPublicSavedList>[0]);
}

export async function writeSavedList(accountId: string, write: SavedListWrite): Promise<PublicSavedList> {
  const existing = await SavedList.findOne({ accountId }).lean();
  if (!existing) {
    const items = mergeSavedItems([], write.items, write.removed, true);
    const created = await SavedList.create({
      accountId,
      listId: write.listId,
      listName: write.listName,
      zip: write.zip,
      alertsEnabled: write.alertsEnabled,
      items,
      coupons: write.coupons ?? [],
      ...(write.starterBook ? { starterBook: write.starterBook } : {}),
      ...(write.tasteProfile ? { tasteProfile: write.tasteProfile } : {}),
      ...(write.pastTrips ? { pastTrips: write.pastTrips } : {}),
      removed: write.removed.slice(-MAX_ITEMS),
      revision: 1,
    });
    return toPublicSavedList(created.toObject() as unknown as Parameters<typeof toPublicSavedList>[0]);
  }
  const current = existing as unknown as {
    items?: SavedListItem[];
    revision: number;
    removed?: RemovedItem[];
  };
  const replace = write.baseRevision != null && write.baseRevision === current.revision;
  const priorRemoved = replace ? [] : current.removed ?? [];
  const items = mergeSavedItems(current.items ?? [], write.items, [...priorRemoved, ...write.removed], replace);
  const saved = await SavedList.findOneAndUpdate(
    { accountId },
    {
      $set: {
        listId: (existing as { listId?: string }).listId || write.listId,
        listName: write.listName,
        zip: write.zip,
        alertsEnabled: write.alertsEnabled,
        items,
        ...(write.coupons ? { coupons: write.coupons } : {}),
        ...(write.starterBook
          ? { starterBook: mergeStarterBooks((existing as { starterBook?: unknown }).starterBook, write.starterBook) }
          : {}),
        ...(write.tasteProfile
          ? { tasteProfile: mergeTasteProfiles((existing as { tasteProfile?: unknown }).tasteProfile, write.tasteProfile) }
          : {}),
        ...(write.pastTrips ? { pastTrips: write.pastTrips } : {}),
        removed: [...priorRemoved, ...write.removed].slice(-MAX_ITEMS),
        revision: current.revision + 1,
      },
    },
    { new: true }
  ).lean();
  return toPublicSavedList(saved as unknown as Parameters<typeof toPublicSavedList>[0]);
}
