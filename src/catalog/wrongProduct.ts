import mongoose, { Schema } from "mongoose";

export const WRONG_PRODUCT_NOTE_MAX = 140;
export const WRONG_PRODUCT_QUERY_MAX = 120;
export const WRONG_PRODUCT_NAME_MAX = 160;
export const WRONG_PRODUCT_STORE_MAX = 40;
export const WRONG_PRODUCT_ID_MAX = 80;
export const WRONG_PRODUCT_RATE_LIMIT = 8;
export const WRONG_PRODUCT_RATE_WINDOW_MS = 10 * 60 * 1000;
export const WRONG_PRODUCT_QUEUE_LIMIT = 40;

const buckets = new Map<string, number[]>();

const flagSchema = new Schema(
  {
    query: { type: String, required: true },
    productName: { type: String, default: "" },
    upc: { type: String, default: "" },
    productId: { type: String, default: "" },
    store: { type: String, default: "" },
    note: { type: String, default: "" },
    /** First three digits of the shopper ZIP. The full ZIP is never stored. */
    zipRegion: { type: String, default: "" },
  },
  { timestamps: true, collection: "catalog_wrong_product_flags" }
);

flagSchema.index({ createdAt: -1 });

export const WrongProductFlag =
  mongoose.models.WrongProductFlag || mongoose.model("WrongProductFlag", flagSchema);

export type WrongProductReport = {
  query: string;
  productName: string;
  upc: string;
  productId: string;
  store: string;
  note: string;
  zipRegion: string;
  at: string;
};

export function resetWrongProductRateLimits(): void {
  buckets.clear();
}

export function allowWrongProductRate(key: string, now = Date.now()): boolean {
  const recent = (buckets.get(key) || []).filter((stamp) => now - stamp < WRONG_PRODUCT_RATE_WINDOW_MS);
  if (recent.length >= WRONG_PRODUCT_RATE_LIMIT) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  return true;
}

function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

/** Strip markup, tokens, emails, and phone numbers from a shopper note. */
export function sanitizeWrongProductNote(value: unknown): string {
  const text = clip(value, WRONG_PRODUCT_NOTE_MAX * 2)
    .replace(/<[^>]*>/g, " ")
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]+=*/gi, "$1 [token]")
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "[token]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g, "[phone]")
    .replace(/(password\s*[:=]\s*)\S+/gi, "$1[filtered]")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, WRONG_PRODUCT_NOTE_MAX);
}

export function zipRegionOf(value: unknown): string | null {
  if (value == null || value === "") return "";
  const zip = String(value).trim();
  if (!/^\d{5}$/.test(zip)) return null;
  return zip.slice(0, 3);
}

function upcOf(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length < 8 || digits.length > 14) return "";
  return digits;
}

export type WrongProductInput = {
  query?: unknown;
  productName?: unknown;
  name?: unknown;
  upc?: unknown;
  productId?: unknown;
  id?: unknown;
  store?: unknown;
  note?: unknown;
  zip?: unknown;
  zipCode?: unknown;
};

export type WrongProductParse =
  | { ok: true; report: Omit<WrongProductReport, "at"> }
  | { ok: false; status: 400; error: string };

export function parseWrongProductReport(body: WrongProductInput | null | undefined): WrongProductParse {
  const record = body && typeof body === "object" ? body : {};
  const query = clip(record.query, WRONG_PRODUCT_QUERY_MAX);
  if (!query) {
    return { ok: false, status: 400, error: "Name the item you were matching." };
  }
  const productName = clip(record.productName ?? record.name, WRONG_PRODUCT_NAME_MAX);
  const upc = upcOf(record.upc);
  const productId = clip(record.productId ?? record.id, WRONG_PRODUCT_ID_MAX);
  if (!productName && !upc && !productId) {
    return { ok: false, status: 400, error: "Name the product, UPC, or catalog id that looked wrong." };
  }
  const zipRegion = zipRegionOf(record.zip ?? record.zipCode);
  if (zipRegion == null) {
    return { ok: false, status: 400, error: "ZIP must be a 5-digit code when it is sent." };
  }
  if (typeof record.note === "string" && record.note.replace(/\s+/g, " ").trim().length > WRONG_PRODUCT_NOTE_MAX) {
    return { ok: false, status: 400, error: `Keep the note to ${WRONG_PRODUCT_NOTE_MAX} characters.` };
  }
  return {
    ok: true,
    report: {
      query,
      productName,
      upc,
      productId,
      store: clip(record.store, WRONG_PRODUCT_STORE_MAX),
      note: sanitizeWrongProductNote(record.note),
      zipRegion,
    },
  };
}

export async function storeWrongProductReport(
  report: Omit<WrongProductReport, "at">
): Promise<WrongProductReport> {
  const saved = await WrongProductFlag.create(report);
  return presentFlag(saved.toObject() as Record<string, unknown>);
}

function presentFlag(row: Record<string, unknown>): WrongProductReport {
  const created = row.createdAt instanceof Date ? row.createdAt : new Date();
  return {
    query: String(row.query || ""),
    productName: String(row.productName || ""),
    upc: String(row.upc || ""),
    productId: String(row.productId || ""),
    store: String(row.store || ""),
    note: String(row.note || ""),
    zipRegion: String(row.zipRegion || ""),
    at: created.toISOString(),
  };
}

/** Newest shopper mismatch flags for the admin match queue. No device, account, or full ZIP. */
export async function listWrongProductFlags(limit = WRONG_PRODUCT_QUEUE_LIMIT): Promise<WrongProductReport[]> {
  const cap = Math.max(1, Math.min(WRONG_PRODUCT_QUEUE_LIMIT, Math.floor(limit) || WRONG_PRODUCT_QUEUE_LIMIT));
  const rows = await WrongProductFlag.find({})
    .sort({ createdAt: -1 })
    .limit(cap)
    .lean<Array<Record<string, unknown>>>();
  return rows.map(presentFlag);
}
