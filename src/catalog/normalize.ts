import { formatUnitPrice, parsePackageSize } from "../packageSize";
import { publishSale } from "../pricing/saleFacts";
import { departmentById, mapToDepartment } from "./departments";
import { stripPromoTags } from "./groceryScope";
import {
  canonicalGtin14,
  expandUpcE,
  gtinCheckDigit,
  gtinJoinKey,
  hasGtinCheckDigit,
  parseGtin,
  type GtinRead,
} from "./gtin";

export { canonicalGtin14, expandUpcE, gtinCheckDigit, parseGtin };
import type {
  BrowseProduct,
  CatalogOffer,
  OfferAvailability,
  OfferPriceSource,
  PackageSizeSummary,
  RawCatalogRecord,
} from "./types";

const STORE_BRANDS = new Set(
  [
    "kroger",
    "simple truth",
    "private selection",
    "great value",
    "marketside",
    "equate",
    "parent's choice",
    "good & gather",
    "market pantry",
    "up & up",
    "favorite day",
    "friendly farms",
    "kirkwood",
    "l'oven fresh",
    "goldhen",
    "earthly grains",
    "reggano",
    "countryside creamery",
    "millville",
    "clancy's",
    "specially selected",
    "aldi",
  ].map((brand) => brand.toLowerCase())
);

const SOURCE_RANK: Record<OfferPriceSource, number> = {
  live: 4,
  partner_feed: 3,
  weekly_ad: 2,
  seed: 1,
};

export function isStoreBrand(brand: string | undefined): boolean {
  const key = brand?.trim().toLowerCase() ?? "";
  return key.length > 0 && STORE_BRANDS.has(key);
}


/** UPC-E, UPC-A, EAN-13, and GTIN-14 are the only lengths that carry a check digit. */
export function hasStandardCheckDigit(digits: string): boolean {
  if (digits.length !== 8 && digits.length !== 12 && digits.length !== 13 && digits.length !== 14) {
    return false;
  }
  return hasGtinCheckDigit(digits);
}


/**
 * Digits-only key shared by Walmart and Kroger.
 *
 * Walmart UPC-A is 12 digits and includes the check digit. EAN-13 and GTIN-14
 * of that same code also include it. Kroger's product code is 13 digits and
 * does not: it is the UPC body padded with leading zeros, and the last digit
 * fails the GTIN check. A valid check digit is dropped, then leading zeros
 * are stripped, so both forms land on the same key. Too-short codes are ignored.
 */
/**
 * A code Kroger can be asked about.
 * Item ids and other short numbers are not UPCs. 8, 13, and 14 digit codes
 * need a GS1 check digit. A 12-digit Walmart UPC-A is accepted even when that
 * digit fails GS1: codes such as 070708200500 are real products this catalog
 * already sends. The stored 13-digit form has dropped the check digit, so a
 * body of 10 to 12 digits still counts. An 11-digit code is a UPC-A that lost
 * its leading zero; pad it and check.
 */
export function isGroceryUpc(upc: string | undefined | null): boolean {
  const raw = upc?.replace(/\D/g, "") ?? "";
  if (!raw) return false;
  const expanded = expandUpcE(raw) ?? raw;
  let digits = expanded;
  if (digits.length === 11 && digits[0] !== "0") {
    digits = `0${digits}`;
  }
  if (walmartPlaceholderUpc(digits)) return false;
  if (digits.length === 12) return true;
  if ((digits.length === 8 || digits.length === 13 || digits.length === 14) && hasStandardCheckDigit(digits)) {
    return true;
  }
  if (krogerPluProductId(digits)) return true;
  if (digits.length === 9 && digits[0] !== "2") return true;
  if (digits.length === 13 && !hasStandardCheckDigit(digits)) {
    if (walmartPlaceholderUpc(digits) || digits[2] === "2") return false;
    const body = digits.replace(/^0+/, "");
    return body.length >= 8 && body.length <= 12;
  }
  return false;
}

/**
 * IFPS produce PLU. Conventional codes are 4 digits from 3000 to 4999.
 * Organic is a 9 in front of that PLU. Kroger stores either form zero-padded
 * to 13 digits, with no check digit.
 */
export function producePlu(value: string | null | undefined): string | null {
  const digits = value?.replace(/\D/g, "") ?? "";
  if (!digits || walmartPlaceholderUpc(digits)) return null;
  const body = digits.replace(/^0+/, "");
  if (digits.length !== body.length && digits.length !== 13) return null;
  if (!(body.length === 4 || (body.length === 5 && body.startsWith("9")))) return null;
  const plu = body.length === 5 ? Number(body.slice(1)) : Number(body);
  if (plu < 3000 || plu > 4999) return null;
  return body;
}

/** 13-digit Kroger productId for a produce PLU. Null when the code is not one. */
export function krogerPluProductId(value: string | null | undefined): string | null {
  const plu = producePlu(value);
  return plu ? plu.padStart(13, "0") : null;
}

/** Walmart fills a missing UPC with 009999… placeholders. Those are not Kroger ids. */
export function walmartPlaceholderUpc(value: string | null | undefined): boolean {
  const digits = value?.replace(/\D/g, "") ?? "";
  return /^0*9999/.test(digits);
}

function rejectedRetailCode(digits: string): boolean {
  if (digits.length >= 4 && digits.length <= 6) return true;
  if (digits.length === 12 && digits[0] === "2") return true;
  if (digits.length === 13 && (digits.startsWith("02") || /^2[0-9]/.test(digits))) return true;
  if (digits.length === 14 && digits[0] === "9") return true;
  return false;
}

export function upcKey(upc: string | undefined | null, read?: GtinRead): string | null {
  const joined = gtinJoinKey(upc, read);
  if (joined) return joined;
  if (read?.source === "kroger-product-id") return null;
  const digits = upc?.replace(/\D/g, "") ?? "";
  if (rejectedRetailCode(digits)) return null;
  if (digits.length < 8 || digits.length > 14) return null;
  // An 8-digit code is UPC-E or it is left out. See the GTIN reader.
  if (digits.length === 8) return null;
  const stripped = digits.replace(/^0+/, "");
  return stripped.length > 0 ? stripped : null;
}

/**
 * Key for one catalog row. A Kroger productId is the 13-digit no-check code.
 * A UPC field that already includes its check digit uses the normal reader.
 */
export function catalogJoinKey(record: {
  storeName?: string | null;
  upc?: string | null;
  productId?: string | null;
  retailerItemId?: string | null;
}): string | null {
  const store = record.storeName?.trim().toLowerCase() ?? "";
  const productId = record.productId?.trim() || record.retailerItemId?.trim() || "";
  // Only an exact 13-digit field is a Kroger productId. A composite id such as
  // `0099999700701-KR` is not, even though its digits are 13 long.
  if (store === "kroger" && /^\d{13}$/.test(productId)) {
    const fromId = gtinJoinKey(productId, { source: "kroger-product-id" });
    const upcDigits = record.upc?.replace(/\D/g, "") ?? "";
    if (fromId && (upcDigits.length === 0 || upcDigits === productId)) return fromId;
    const fromUpc = upcKey(record.upc);
    if (fromId && fromUpc === fromId) return fromId;
    if (fromUpc) return fromUpc;
    if (fromId) return fromId;
  }
  return upcKey(record.upc);
}

/**
 * 13-digit Kroger `filter.productId`.
 * The UPC-A check digit is removed and the 11-digit body is zero-padded.
 * A 13-digit Kroger id is rebuilt the same way, including when its last
 * digit accidentally passes the GS1 check.
 */
export function krogerProductIdForLookup(upc: string | undefined | null, read?: GtinRead): string | null {
  const pluId = krogerPluProductId(upc);
  if (pluId) return pluId;
  const digits = upc?.replace(/\D/g, "") ?? "";
  if (walmartPlaceholderUpc(digits)) return null;
  if (digits.length === 9 && digits[0] !== "2") return digits.padStart(13, "0");
  if (read?.source === "kroger-product-id") {
    const parsed = parseGtin(digits, { source: "kroger-product-id" });
    return parsed?.upcBody ? parsed.upcBody.padStart(13, "0") : null;
  }
  const parsed = parseGtin(digits);
  if (parsed?.indicator === 0 && parsed.upcBody) return parsed.upcBody.padStart(13, "0");
  if (digits.length === 13) {
    const asKroger = parseGtin(digits, { source: "kroger-product-id" });
    if (asKroger?.upcBody) return asKroger.upcBody.padStart(13, "0");
  }
  const expanded = expandUpcE(digits);
  const code = expanded || digits;
  if (code.length === 12 || (code.length === 11 && code[0] !== "0")) {
    return code.slice(0, -1).padStart(13, "0");
  }
  return null;
}

/**
 * Digits to store for a UPC. This is the same 13-digit Kroger id
 * {@link krogerProductIdForLookup} sends, so lookup and storage stay aligned.
 * The raw digits are kept when padding would change the shared UPC key or the
 * Walmart check-digit form.
 */
export function upcForStorage(upc: string | undefined | null): string | undefined {
  const digits = upc?.replace(/\D/g, "") ?? "";
  if (!digits || !upcKey(digits)) {
    return undefined;
  }
  const padded = krogerProductIdForLookup(digits);
  if (!padded || upcKey(padded) !== upcKey(digits)) {
    return digits;
  }
  const walmartBefore = walmartUpcForLookup(digits);
  const walmartAfter = walmartUpcForLookup(padded);
  if (walmartBefore && walmartAfter && walmartBefore !== walmartAfter) {
    return digits;
  }
  return padded;
}

/** 12-digit UPC-A with check digit, for Walmart Affiliate `GET /items?upc=`. */
export function walmartUpcForLookup(upc: string | undefined | null): string | null {
  const digits = upc?.replace(/\D/g, "") ?? "";
  // A produce PLU is not a UPC. Padding 4011 to 0000000004011 and then
  // inventing UPC-A 000000040112 spends a Walmart call on a made-up barcode.
  if (krogerPluProductId(digits)) return null;
  if (digits.length === 13) {
    const asKroger = parseGtin(digits, { source: "kroger-product-id" });
    if (asKroger?.upcA) return asKroger.upcA;
  }
  const parsed = parseGtin(upc);
  if (parsed?.indicator === 0 && parsed.upcA) return parsed.upcA;
  if (digits.length === 12 || (digits.length === 11 && digits[0] !== "0")) {
    const body = digits.slice(0, -1).padStart(11, "0");
    return `${body}${gtinCheckDigit(body)}`;
  }
  if (digits.length >= 8 && digits.length <= 11) {
    const body = digits.padStart(11, "0");
    return `${body}${gtinCheckDigit(body)}`;
  }
  return null;
}

function pushCode(out: string[], code: string | null | undefined, pattern: RegExp): void {
  const digits = code?.replace(/\D/g, "") ?? "";
  if (!pattern.test(digits) || out.includes(digits)) {
    return;
  }
  out.push(digits);
}

/**
 * The only code sent as Walmart Affiliate `upc`.
 * EAN-13 and GTIN-14 are the same item with extra zeros. Walmart answers
 * those with "UPC not found", and each try was counted as a miss.
 */
export function walmartLookupCodes(upc: string | undefined | null): string[] {
  const out: string[] = [];
  pushCode(out, walmartUpcForLookup(upc), /^\d{12}$/);
  return out;
}

export type StoreLookupFormats = {
  /** 13-digit Kroger `filter.productId`. The check digit is removed. */
  krogerProductId: string | null;
  /** Consumer GTIN-14 (indicator 0). Kroger's list API rejects this shape. */
  gtin14: string | null;
  /** Digits as stored, with no rewrite. */
  stored: string;
  /** 12-digit UPC-A with the check digit. The Walmart `upc` parameter. */
  upcA: string | null;
};

/** Every form a replay can try. Ingest sends only `krogerProductId` and `upcA`. */
export function storeLookupFormats(value: string | null | undefined): StoreLookupFormats {
  const stored = value?.replace(/\D/g, "") ?? "";
  const upcA = walmartUpcForLookup(stored);
  return {
    krogerProductId: krogerRequestId(stored),
    gtin14: upcA ? `00${upcA}` : null,
    stored,
    upcA,
  };
}

/**
 * Id to send as `filter.productId`.
 * A value that is already 13 digits is the stored Kroger id. Running it
 * through {@link krogerProductIdForLookup} again drops a last digit that
 * only accidentally passes the GTIN check, and Kroger then looks up a
 * different product. Shorter and longer codes are normalized once.
 */
export function krogerRequestId(upc: string | undefined | null): string | null {
  const pluId = krogerPluProductId(upc);
  if (pluId) return pluId;
  const digits = upc?.replace(/\D/g, "") ?? "";
  if (walmartPlaceholderUpc(digits)) return null;
  if (digits.length === 13) return krogerProductIdForLookup(digits, { source: "kroger-product-id" });
  return krogerProductIdForLookup(digits);
}

/** The one id shape match lookup and refresh send. The probe tries every shape. */
export const KROGER_LOOKUP_FORMATS = ["no-check", "with-check", "upc-a", "gtin-14", "plu"] as const;

export type KrogerLookupFormat = (typeof KROGER_LOOKUP_FORMATS)[number];

export function configuredKrogerLookupFormat(env: NodeJS.ProcessEnv = process.env): KrogerLookupFormat {
  const raw = (env.KROGER_LOOKUP_FORMAT || "no-check").trim().toLowerCase();
  return (KROGER_LOOKUP_FORMATS as readonly string[]).includes(raw) ? (raw as KrogerLookupFormat) : "no-check";
}

/**
 * One candidate code. Null when this UPC has no value in that shape.
 * A produce PLU (4 digits, or 5 with a leading 9, including a 13-digit pad
 * such as 0000000004011) only has the padded PLU. UPC-A, with-check, and
 * GTIN-14 would invent a barcode from those digits, so they are not sent.
 */
export function krogerFormatCode(upc: string | null | undefined, format: KrogerLookupFormat): string | null {
  const digits = upc?.replace(/\D/g, "") ?? "";
  const pluId = krogerPluProductId(digits);
  if (pluId) {
    if (format === "plu" || format === "no-check") return pluId;
    return null;
  }
  if (format === "plu") return null;
  const upcA = walmartUpcForLookup(digits);
  if (format === "upc-a") return upcA && /^\d{12}$/.test(upcA) ? upcA : null;
  if (format === "gtin-14") return upcA ? `00${upcA}` : null;
  if (format === "with-check") {
    const withCheck = upcA ? `0${upcA}` : null;
    return withCheck && /^\d{13}$/.test(withCheck) ? withCheck : null;
  }
  return krogerRequestId(digits);
}

export type KrogerProbeCandidate = { format: KrogerLookupFormat; code: string };

/**
 * Id shapes a probe can send. A PLU is only the padded PLU.
 * Term search is added by the probe.
 */
export function krogerProbeCandidates(upc: string | null | undefined): KrogerProbeCandidate[] {
  const pluId = krogerPluProductId(upc);
  if (pluId) return [{ format: "plu", code: pluId }];
  const out: KrogerProbeCandidate[] = [];
  for (const format of KROGER_LOOKUP_FORMATS) {
    const code = krogerFormatCode(upc, format);
    if (!code || out.some((row) => row.code === code)) continue;
    out.push({ format, code });
  }
  return out;
}

/**
 * The product id match lookup and refresh send, with no second rewrite.
 * A PLU is always the padded PLU. Any other code uses `KROGER_LOOKUP_FORMAT`
 * (default `no-check`). `plu` on a normal UPC returns null so nothing is sent.
 */
export function krogerWireId(upc: string | undefined | null): string | null {
  const pluId = krogerPluProductId(upc);
  if (pluId) return pluId;
  return krogerFormatCode(upc, configuredKrogerLookupFormat());
}

/**
 * The one product id match lookup sends.
 * `KROGER_LOOKUP_FORMAT` picks the shape (default `no-check`). The probe tries
 * the other shapes. This list does not guess a second id.
 */
export function krogerLookupCodes(upc: string | undefined | null): string[] {
  const code = krogerWireId(upc);
  return code ? [code] : [];
}

function availabilityOf(value: OfferAvailability | undefined): OfferAvailability {
  return value ?? "unknown";
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function uniqueImages(urls: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const images: string[] = [];
  for (const url of urls) {
    const trimmed = url?.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    images.push(trimmed);
    if (images.length >= 4) {
      break;
    }
  }
  return images;
}

export function offerFromRecord(record: RawCatalogRecord): {
  offer: CatalogOffer;
  departmentId: string;
  subcategory?: string;
  packageSize?: PackageSizeSummary;
  storeBrand: boolean;
  imageUrls: string[];
} | null {
  const name = stripPromoTags(record.name);
  const brand = stripPromoTags(record.brand.trim()) || record.storeName.trim();
  const storeName = record.storeName.trim();
  if (!name || !storeName || !Number.isFinite(record.price) || record.price < 0) {
    return null;
  }

  const mapped = mapToDepartment(record.categories, name, {
    departmentId: record.departmentId,
    subcategory: record.subcategory,
  });
  const parsed = parsePackageSize(record.size) ?? parsePackageSize(name);
  const packageSize = parsed
    ? { dimension: parsed.dimension, amount: parsed.amount, label: parsed.label }
    : undefined;
  const unit = packageSize ? formatUnitPrice(record.price, packageSize) : null;
  const sizeLabel = record.size?.trim() || packageSize?.label;
  const upc = upcKey(record.upc) ? record.upc?.replace(/\D/g, "") : undefined;
  const productId = record.productId?.trim() || record.retailerItemId?.trim() || undefined;

  const offer: CatalogOffer = {
    storeName,
    price: Math.round(record.price * 100) / 100,
    onSale: Boolean(record.onSale),
    ...(publishSale({
      price: record.price,
      onSale: Boolean(record.onSale),
      regularPrice: record.regularPrice,
      saleEndsOn: record.saleEndsOn,
    }) ?? {}),
    availability: availabilityOf(record.availability),
    priceSource: record.priceSource,
    ...(unit ?? {}),
    ...(sizeLabel ? { sizeLabel } : {}),
    ...(productId ? { productId, retailerItemId: record.retailerItemId?.trim() || productId } : {}),
    ...(upc ? { upc } : {}),
    ...(record.locationId?.trim() ? { locationId: record.locationId.trim() } : {}),
  };

  return {
    offer,
    departmentId: mapped.departmentId,
    subcategory: mapped.subcategory,
    packageSize,
    storeBrand: record.storeBrand ?? isStoreBrand(brand),
    imageUrls: uniqueImages(record.imageUrls ?? []),
  };
}

type GroupBucket = {
  id: string;
  masterKey?: string;
  upc?: string;
  names: Map<string, number>;
  brands: Map<string, number>;
  departments: Map<string, number>;
  subcategories: Map<string, number>;
  images: string[];
  sizeLabel?: string;
  packageSize?: PackageSizeSummary;
  storeBrandVotes: number;
  brandVotes: number;
  offers: CatalogOffer[];
};

function bump(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function winner(map: Map<string, number>, preferLonger = false): string {
  let best = "";
  let bestCount = -1;
  for (const [key, count] of map) {
    if (
      count > bestCount ||
      (count === bestCount && preferLonger && key.length > best.length) ||
      (count === bestCount && !preferLonger && key.localeCompare(best) < 0)
    ) {
      best = key;
      bestCount = count;
    }
  }
  return best;
}

function pickBestOffer(offers: CatalogOffer[]): CatalogOffer {
  const purchasable = offers.filter((offer) => offer.availability !== "out_of_stock");
  const pool = purchasable.length > 0 ? purchasable : offers;
  return [...pool].sort((a, b) => a.price - b.price || a.storeName.localeCompare(b.storeName))[0];
}

function dedupeOffers(offers: CatalogOffer[]): CatalogOffer[] {
  const byStore = new Map<string, CatalogOffer>();
  for (const offer of offers) {
    const key = offer.storeName.toLowerCase();
    const existing = byStore.get(key);
    if (!existing) {
      byStore.set(key, offer);
      continue;
    }
    const rank = SOURCE_RANK[offer.priceSource] - SOURCE_RANK[existing.priceSource];
    if (rank > 0 || (rank === 0 && offer.price < existing.price)) {
      byStore.set(key, offer);
    }
  }
  return [...byStore.values()].sort((a, b) => a.price - b.price || a.storeName.localeCompare(b.storeName));
}

/**
 * Group store offers that share a UPC into one product. Offers with no usable
 * UPC stay as their own card so a missing code never glues two foods together.
 * When the same store sends both a demo row and a live row, the live price wins.
 */
export function groupOffersByUpc(records: RawCatalogRecord[]): BrowseProduct[] {
  const groups = new Map<string, GroupBucket>();

  for (const record of records) {
    const built = offerFromRecord(record);
    if (!built) {
      continue;
    }
    const key = catalogJoinKey(record);
    const id = key
      ? `upc:${key}`
      : `local:${slug(record.storeName)}:${slug(record.brand)}:${slug(stripPromoTags(record.name))}:${slug(built.offer.sizeLabel ?? "")}`;
    let bucket = groups.get(id);
    if (!bucket) {
      bucket = {
        id,
        ...(record.masterKey ? { masterKey: record.masterKey } : {}),
        ...(key ? { upc: record.upc?.replace(/\D/g, "") } : {}),
        names: new Map(),
        brands: new Map(),
        departments: new Map(),
        subcategories: new Map(),
        images: [],
        storeBrandVotes: 0,
        brandVotes: 0,
        offers: [],
      };
      groups.set(id, bucket);
    }
    bump(bucket.names, stripPromoTags(record.name));
    bump(bucket.brands, stripPromoTags(record.brand.trim()) || record.storeName.trim());
    bump(bucket.departments, built.departmentId);
    if (built.subcategory) {
      bump(bucket.subcategories, built.subcategory);
    }
    bucket.brandVotes += 1;
    if (built.storeBrand) {
      bucket.storeBrandVotes += 1;
    }
    bucket.images = uniqueImages([...bucket.images, ...built.imageUrls]);
    if (!bucket.packageSize && built.packageSize) {
      bucket.packageSize = built.packageSize;
      bucket.sizeLabel = built.offer.sizeLabel;
    }
    bucket.offers.push(built.offer);
  }

  const products: BrowseProduct[] = [];
  for (const bucket of groups.values()) {
    const offers = dedupeOffers(bucket.offers);
    const bestOffer = pickBestOffer(offers);
    if (!bestOffer) {
      continue;
    }
    const departmentId = winner(bucket.departments);
    const department = departmentById(departmentId);
    const name = winner(bucket.names, true);
    const brand = winner(bucket.brands);
    products.push({
      id: bucket.id,
      ...(bucket.masterKey ? { masterKey: bucket.masterKey } : {}),
      ...(bucket.upc ? { upc: bucket.upc } : {}),
      name,
      brand,
      imageUrls: bucket.images,
      departmentId,
      departmentName: department?.name ?? "Other",
      ...(winner(bucket.subcategories) ? { subcategory: winner(bucket.subcategories) } : {}),
      ...(bucket.sizeLabel ? { sizeLabel: bucket.sizeLabel } : {}),
      ...(bucket.packageSize ? { packageSize: bucket.packageSize } : {}),
      storeBrand: bucket.storeBrandVotes > 0 && bucket.storeBrandVotes === bucket.brandVotes,
      offers,
      bestOffer,
    });
  }

  return products.sort((a, b) => a.name.localeCompare(b.name) || a.brand.localeCompare(b.brand) || a.id.localeCompare(b.id));
}
