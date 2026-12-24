import { krogerAisleLabel } from "./catalog/krogerAisle";
import { krogerProductIdForLookup, krogerRequestId } from "./catalog/normalize";
import { krogerProductIdList } from "./ingest/krogerBatch";
import { krogerStartParam } from "./ingest/krogerTerms";
import { readKrogerStore, readKrogerStoreRecord, rememberKrogerStore } from "./krogerLocationCache";
import {
  bannerForZip,
  bannerFromChain,
  groceryLocations,
  isGroceryKrogerLocation,
  pickGroceryLocation,
  type KrogerBanner,
} from "./kroger/banners";
import { buildKrogerSearchTerm, shorterKrogerSearchTerm } from "./krogerSearchTerm";
import type { CatalogProduct } from "./optimizeGroceryList";
import { krogerSale } from "./pricing/saleFacts";

const KROGER_API_BASE = "https://api.kroger.com/v1";
const TOKEN_ENDPOINT = `${KROGER_API_BASE}/connect/oauth2/token`;
const LOCATIONS_ENDPOINT = `${KROGER_API_BASE}/locations`;
const PRODUCTS_ENDPOINT = `${KROGER_API_BASE}/products`;

/** Catalog location used when Kroger API credentials are not configured. */
export const DEMO_KROGER_LOCATION_ID = "01400441";

export type KrogerLocationSource = "live" | "cached" | "demo";

export type KrogerLocationResult = {
  locationId: string;
  source: KrogerLocationSource;
  zip: string;
  /** True when a configured lookup failed and the id is a fallback. */
  lookupFailed: boolean;
};

/**
 * Plain line for the plan when prices are not from the ZIP's live store.
 * Empty when the lookup succeeded or Kroger is not configured.
 */
export function krogerStoreNote(result: KrogerLocationResult | null | undefined): string {
  if (!result?.lookupFailed || result.source === "live") return "";
  if (result.source === "cached") {
    return `Prices are from the last Kroger store we saved for ZIP ${result.zip}, not a fresh store lookup.`;
  }
  return `Prices are from a sample Kroger store, not the store for ZIP ${result.zip}. Kroger's store list didn't answer.`;
}

/**
 * Locations and Products use the client-credentials product scope.
 * A cart scope (`cart.basic:write`) on KROGER_SCOPE is for shopper login, not
 * this token. Sending it here makes Locations answer 403.
 */
function productScope(): string {
  const configured = process.env.KROGER_SCOPE?.trim() || "";
  if (!configured || /\bcart\b|:write|profile\./i.test(configured)) {
    return "product.compact";
  }
  return configured;
}

type TokenResponse = {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

type KrogerLocation = {
  locationId?: string;
  chain?: string;
  name?: string;
  departments?: Array<{ departmentId?: string; name?: string }>;
};

type LocationsResponse = {
  data?: KrogerLocation[];
};

type KrogerPrice = {
  regular?: number;
  promo?: number;
};

type KrogerImageSize = { size?: string; url?: string };
type KrogerImage = { perspective?: string; sizes?: KrogerImageSize[] };
type KrogerInventory = { stockLevel?: string };

type KrogerProductItem = {
  itemId?: string;
  size?: string;
  price?: KrogerPrice;
  nationalPrice?: KrogerPrice;
  inventory?: KrogerInventory;
};

const RATE_HEADER = /^(retry-after|ratelimit-.*|x-ratelimit-.*|x-rate-limit-.*)$/i;

function krogerRateHeaders(response: Response): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    if (!value.trim() || !RATE_HEADER.test(key)) return;
    out[key.toLowerCase()] = value.slice(0, 200);
  });
  return Object.keys(out).length > 0 ? out : undefined;
}

export class KrogerPricingError extends Error {
  readonly code: "missing_credentials" | "http" | "network";

  readonly status?: number;

  /** Response body from a failed HTTP call, trimmed. No Authorization header. */
  readonly body?: string;

  /** Retry-After and rate-limit headers only. */
  readonly headers?: Record<string, string>;

  constructor(
    message: string,
    code: "missing_credentials" | "http" | "network" = "http",
    status?: number,
    body?: string,
    headers?: Record<string, string>
  ) {
    super(message);
    this.name = "KrogerPricingError";
    this.code = code;
    this.status = status;
    this.body = body;
    this.headers = headers;
  }
}

type KrogerProduct = {
  productId?: string;
  upc?: string;
  brand?: string;
  description?: string;
  categories?: unknown;
  images?: KrogerImage[];
  items?: KrogerProductItem[];
  aisleLocations?: unknown;
};

export { krogerAisleLabel };

type ProductsResponse = {
  data?: KrogerProduct[];
};

const groceryUnits = ["oz", "lbs", "count", "g", "kg", "ml", "l", "gal"] as const;
type GroceryUnit = (typeof groceryUnits)[number];

function parseKrogerUnit(size?: string): GroceryUnit {
  const value = (size ?? "").toLowerCase();
  if (/\bgal/.test(value)) return "gal";
  if (/\bfl\s*oz|\boz\b/.test(value)) return "oz";
  if (/\blbs?\b|\bpounds?\b/.test(value)) return "lbs";
  if (/\bkg\b/.test(value)) return "kg";
  if (/\bml\b/.test(value)) return "ml";
  if (/\bl\b/.test(value)) return "l";
  if (/\bg\b/.test(value)) return "g";
  return "count";
}

function priceFrom(price?: KrogerPrice): number | null {
  const promo = price?.promo;
  const regular = price?.regular;
  if (typeof promo === "number" && promo > 0) {
    return promo;
  }
  if (typeof regular === "number" && regular >= 0) {
    return regular;
  }
  return null;
}

function pickKrogerPrice(item?: KrogerProductItem): number | null {
  return priceFrom(item?.price) ?? priceFrom(item?.nationalPrice);
}

function pricedItem(product: KrogerProduct): KrogerProductItem | undefined {
  return (product.items ?? []).find((item) => pickKrogerPrice(item) !== null);
}

function categoryNames(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const names: string[] = [];
  for (const entry of value) {
    if (typeof entry === "string" && entry.trim()) {
      names.push(entry.trim());
    } else if (entry && typeof entry === "object" && "name" in entry) {
      const name = (entry as { name?: unknown }).name;
      if (typeof name === "string" && name.trim()) {
        names.push(name.trim());
      }
    }
  }
  return names;
}

function krogerImageUrls(images: KrogerImage[] | undefined): string[] {
  const ranked = [...(images ?? [])].sort((a, b) => perspectiveRank(a.perspective) - perspectiveRank(b.perspective));
  const urls: string[] = [];
  for (const image of ranked) {
    const sizes = [...(image.sizes ?? [])].sort((a, b) => {
      const rank = (size?: string) =>
        size === "xlarge" ? 4 : size === "large" ? 3 : size === "medium" ? 2 : size === "small" ? 1 : 0;
      return rank(b.size) - rank(a.size);
    });
    const url = sizes.find((size) => size.url?.trim())?.url?.trim();
    if (url) {
      urls.push(url);
    }
  }
  return urls.slice(0, 4);
}

function perspectiveRank(perspective?: string): number {
  const value = (perspective || "").toLowerCase();
  if (value.includes("front")) return 0;
  if (value.includes("nutri") || value.includes("ingredient") || value.includes("drug") || value.includes("barcode")) return 4;
  if (value.includes("back")) return 3;
  return 1;
}

function krogerAvailability(item?: KrogerProductItem): "in_stock" | "out_of_stock" | "unknown" {
  const level = item?.inventory?.stockLevel?.trim().toUpperCase();
  if (!level) {
    return "unknown";
  }
  if (level.includes("OUT")) {
    return "out_of_stock";
  }
  return "in_stock";
}

function toCatalogProduct(
  product: KrogerProduct,
  locationId?: string
): CatalogProduct | null {
  const name = product.description?.trim();
  const item = pricedItem(product) ?? product.items?.[0];
  const price = pickKrogerPrice(item);
  if (!name || price === null) {
    return null;
  }

  const unit = parseKrogerUnit(item?.size);
  const productId = product.productId?.trim();
  const upc = product.upc?.trim() || productId;
  const size = item?.size?.trim();
  const categories = categoryNames(product.categories);
  const imageUrls = krogerImageUrls(product.images);
  const aisleLocation = krogerAisleLabel(product);
  const regular = item?.price?.regular ?? item?.nationalPrice?.regular;
  const promo = item?.price?.promo ?? item?.nationalPrice?.promo;
  const sale = krogerSale(price, regular, promo);
  return {
    name,
    brand: product.brand?.trim() || "Kroger",
    storeName: "Kroger",
    locationId,
    ...(productId ? { productId } : {}),
    ...(upc ? { upc } : {}),
    ...(size ? { size } : {}),
    ...(categories.length > 0 ? { categories } : {}),
    ...(aisleLocation ? { aisleLocation } : {}),
    ...(imageUrls.length > 0 ? { imageUrls } : {}),
    ...(sale ?? {}),
    availability: krogerAvailability(item),
    price,
    unit,
    normalizedUnit: unit,
  };
}

function readCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.KROGER_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.KROGER_CLIENT_SECRET?.trim() ?? "";

  if (!clientId || !clientSecret) {
    throw new KrogerPricingError(
      "Kroger API credentials are missing. Set KROGER_CLIENT_ID and KROGER_CLIENT_SECRET on the server.",
      "missing_credentials"
    );
  }

  return { clientId, clientSecret };
}

function demoLocationId(): string {
  return process.env.KROGER_MOCK_LOCATION_ID?.trim() || DEMO_KROGER_LOCATION_ID;
}

function normalizeZip(zipCode: string): string {
  const zip = zipCode.trim();
  if (!/^\d{5}(?:-\d{4})?$/.test(zip)) {
    throw new Error(`Invalid ZIP code: ${zipCode}`);
  }

  return zip.slice(0, 5);
}

/**
 * Client for Kroger's public Locations API (api.kroger.com).
 * Tokens are fetched once via client-credentials and reused until they expire.
 */
const KROGER_SEARCH_CACHE_TTL_MS = 60_000;
const KROGER_SEARCH_CACHE_MAX = 200;

export class KrogerService {
  private accessToken: string | null = null;
  private tokenExpiresAtMs = 0;
  private searchCache = new Map<string, { expiresAt: number; products: CatalogProduct[] }>();
  private searchInflight = new Map<string, Promise<CatalogProduct[]>>();
  lastLocationResult: KrogerLocationResult | null = null;
  private bannersByZip = new Map<string, { expiresAt: number; banner: KrogerBanner; locationId: string | null; chain: string; source: "live" | "cached" | "zip" | "demo" }>();
  locationsCalls = 0;

  /** Test helper. Drops cached shopper searches. */
  clearSearchCache(): void {
    this.searchCache.clear();
    this.searchInflight.clear();
  }

  clearBannerCache(): void {
    this.bannersByZip.clear();
    this.locationsCalls = 0;
  }

  async getAccessToken(force = false): Promise<string> {
    const now = Date.now();
    if (!force && this.accessToken && now < this.tokenExpiresAtMs) {
      return this.accessToken;
    }
    this.accessToken = null;
    this.tokenExpiresAtMs = 0;

    const { clientId, clientSecret } = readCredentials();
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      scope: productScope(),
    });

    const response = await fetch(TOKEN_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
      signal: AbortSignal.timeout(8_000),
    });

    const payload = (await response.json()) as TokenResponse;
    if (!response.ok || !payload.access_token) {
      throw new KrogerPricingError(
        payload.error_description ||
          payload.error ||
          `Kroger token request failed (${response.status})`,
        "http"
      );
    }

    const lifetimeMs = Math.max((payload.expires_in ?? 1800) - 60, 30) * 1000;
    this.accessToken = payload.access_token;
    this.tokenExpiresAtMs = now + lifetimeMs;
    return this.accessToken;
  }

  /**
   * GET /v1/locations?filter.zipCode.near={zip}&filter.limit={limit}
   * Throws when credentials are missing, the ZIP is invalid, or no store is in range.
   * A 401/403 drops the cached token and retries once. The first id is the closest store.
   */
  private async lookupStoreLocations(zipCode: string, limit: number, attempt = 0): Promise<string[]> {
    const zip = normalizeZip(zipCode);
    const clientId = process.env.KROGER_CLIENT_ID?.trim() ?? "";
    const clientSecret = process.env.KROGER_CLIENT_SECRET?.trim() ?? "";
    if (!clientId || !clientSecret) {
      throw new KrogerPricingError(
        "Kroger API credentials are missing. Set KROGER_CLIENT_ID and KROGER_CLIENT_SECRET on the server.",
        "missing_credentials"
      );
    }

    const token = await this.getAccessToken(attempt > 0);
    const fetchLimit = Math.max(limit, 20);
    this.locationsCalls += 1;
    const query = new URLSearchParams({
      "filter.zipCode.near": zip,
      "filter.limit": String(fetchLimit),
    });

    const response = await fetch(`${LOCATIONS_ENDPOINT}?${query.toString()}`, {
      method: "GET",
      cache: "no-cache",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      if ((response.status === 401 || response.status === 403) && attempt === 0) {
        console.warn(
          `Kroger Locations API ${response.status} for ZIP ${zip} with scope ${productScope()}; refreshing the client-credentials token and retrying once`
        );
        this.accessToken = null;
        this.tokenExpiresAtMs = 0;
        return this.lookupStoreLocations(zip, limit, attempt + 1);
      }
      throw new KrogerPricingError(
        `Kroger locations request failed (${response.status}) for ZIP ${zip}`,
        "http",
        response.status,
        undefined,
        krogerRateHeaders(response)
      );
    }

    const payload = (await response.json()) as LocationsResponse;
    const grocery = groceryLocations(
      (payload.data ?? []).map((row) => ({
        ...row,
        departments: (row.departments || []).map((dept) => ({ id: dept.departmentId, name: dept.name })),
      }))
    );
    const locationIds = grocery
      .map((row) => row.locationId?.trim() || "")
      .filter((id) => id.length > 0)
      .slice(0, Math.max(1, limit));
    const closest = pickGroceryLocation(grocery);
    const locationId = closest?.locationId?.trim() || locationIds[0];
    if (!locationId) {
      throw new Error(`No Kroger store found near ZIP ${zip}`);
    }
    await rememberKrogerStore(zip, locationId, closest?.chain || grocery[0]?.chain);
    this.bannersByZip.set(zip, {
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      banner: bannerFromChain(closest?.chain || grocery[0]?.chain, closest?.name || grocery[0]?.name),
      locationId,
      chain: String(closest?.chain || grocery[0]?.chain || ""),
      source: "live",
    });
    return locationIds;
  }

  /** Closest store. Shopper pricing and the crawl cursor keep asking for one. */
  private async lookupClosestStoreLocation(zipCode: string, attempt = 0): Promise<string> {
    const locationIds = await this.lookupStoreLocations(zipCode, 1, attempt);
    return locationIds[0];
  }

  /**
   * Closest store for shopper pricing.
   * A configured lookup that finds no store does not reuse a saved id or the demo store.
   * A configured lookup that fails for another reason (the API is down) may reuse the
   * last real store saved for this same ZIP. It never substitutes the demo store.
   * The demo id is only for a server that has no Kroger credentials.
   */
  async resolveClosestStore(zipCode: string): Promise<KrogerLocationResult> {
    const zip = normalizeZip(zipCode);
    try {
      const locationId = await this.lookupClosestStoreLocation(zip);
      const result: KrogerLocationResult = { locationId, source: "live", zip, lookupFailed: false };
      this.lastLocationResult = result;
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/Invalid ZIP code/.test(message)) {
        throw error;
      }
      const unconfigured = error instanceof KrogerPricingError && error.code === "missing_credentials";
      if (unconfigured) {
        const result: KrogerLocationResult = {
          locationId: demoLocationId(),
          source: "demo",
          zip,
          lookupFailed: false,
        };
        this.lastLocationResult = result;
        return result;
      }
      const noStore = /No Kroger store found/i.test(message);
      if (!noStore) {
        const cached = await readKrogerStoreRecord(zip);
        const demo = demoLocationId();
        if (
          cached?.locationId &&
          cached.locationId !== demo &&
          isGroceryKrogerLocation({ locationId: cached.locationId, chain: cached.chain, name: cached.chain })
        ) {
          console.warn(
            `Kroger Locations API unavailable (${message}); using last store ${cached.locationId} for ZIP ${zip}`
          );
          const result: KrogerLocationResult = { locationId: cached.locationId, source: "cached", zip, lookupFailed: true };
          this.lastLocationResult = result;
          return result;
        }
      }
      throw error instanceof Error ? error : new Error(message);
    }
  }

  /**
   * Closest store for shopper pricing. With credentials, a miss or a demo id is not returned.
   */
  async getClosestStoreLocation(zipCode: string): Promise<string> {
    const resolved = await this.resolveClosestStore(zipCode);
    return resolved.locationId;
  }

  /**
   * Closest store for catalog ingest. Returns null when the lookup fails.
   * Never substitutes the demo location id, which the Products API rejects.
   */
  async getClosestStoreLocationStrict(zipCode: string): Promise<string | null> {
    try {
      return await this.lookupClosestStoreLocation(zipCode);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/Invalid ZIP code/.test(message)) {
        throw error;
      }
      return null;
    }
  }

  /**
   * Nearby stores for a product-id miss. The crawl still prices at the closest
   * store first. A locations outage returns the last saved store instead of failing the lookup.
   */
  /**
   * Grocery banner near this ZIP. Fuel and convenience chains are skipped.
   * Demo and missing-credential lookups fall back to the ZIP map, then Kroger.
   */
  async resolveBannerForZip(zipCode: string): Promise<{
    zip: string;
    locationId: string | null;
    chain: string;
    banner: KrogerBanner;
    source: "live" | "cached" | "zip" | "demo";
  }> {
    const zip = normalizeZip(zipCode);
    const hit = this.bannersByZip.get(zip);
    if (hit && hit.expiresAt > Date.now()) {
      return { zip, locationId: hit.locationId, chain: hit.chain, banner: hit.banner, source: hit.source };
    }
    try {
      await this.lookupStoreLocations(zip, 1);
      const cached = await readKrogerStoreRecord(zip);
      const stored = this.bannersByZip.get(zip);
      const banner = stored?.banner || bannerFromChain(cached?.chain) || bannerForZip(zip);
      const result = {
        zip,
        locationId: cached?.locationId || stored?.locationId || this.lastLocationResult?.locationId || null,
        chain: cached?.chain || banner.name,
        banner,
        source: "live" as const,
      };
      this.bannersByZip.set(zip, { ...result, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/Invalid ZIP code/.test(message)) throw error;
      const cached = await readKrogerStoreRecord(zip);
      if (cached?.chain && isGroceryKrogerLocation({ locationId: cached.locationId, chain: cached.chain, name: cached.chain })) {
        const banner = bannerFromChain(cached.chain);
        const result = { zip, locationId: cached.locationId, chain: cached.chain, banner, source: "cached" as const };
        this.bannersByZip.set(zip, { ...result, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
        return result;
      }
      const unconfigured = error instanceof KrogerPricingError && error.code === "missing_credentials";
      const banner = bannerForZip(zip);
      const result = {
        zip,
        locationId: cached?.locationId || null,
        chain: banner.name,
        banner,
        source: (unconfigured ? "demo" : "zip") as "demo" | "zip",
      };
      this.bannersByZip.set(zip, {
        ...result,
        expiresAt: Date.now() + (unconfigured ? 24 * 60 * 60 * 1000 : 15 * 60 * 1000),
      });
      return result;
    }
  }

  async listNearbyStoreLocations(zipCode: string, limit = 4): Promise<string[]> {
    const cap = Math.max(1, Math.min(8, Math.floor(limit)));
    try {
      return await this.lookupStoreLocations(zipCode, cap);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/Invalid ZIP code/.test(message)) {
        throw error;
      }
      const cached = await readKrogerStore(normalizeZip(zipCode));
      const demo = demoLocationId();
      return cached && cached !== demo ? [cached] : [];
    }
  }

  private async fetchProductPayload(
    term: string,
    locationId?: string,
    paging?: { start?: number; limit?: number; brand?: string; productId?: string }
  ): Promise<{ products: KrogerProduct[]; status: number }> {
    const token = await this.getAccessToken();
    const limit = Math.min(Math.max(paging?.limit ?? 25, 1), 200);
    const params = new URLSearchParams({
      "filter.limit": String(limit),
    });
    const productId = paging?.productId?.trim();
    if (productId) {
      params.set("filter.productId", productId);
    } else {
      params.set("filter.term", term);
    }
    const startParam = krogerStartParam(paging?.start);
    if (startParam.action === "too-high") {
      throw new KrogerPricingError(
        `Kroger filter.start ${Math.floor(paging?.start ?? 0)} is above 250 and was not sent`,
        "http",
        400
      );
    }
    if (startParam.action === "send") {
      params.set("filter.start", String(startParam.value));
    }
    if (paging?.brand?.trim()) {
      params.set("filter.brand", paging.brand.trim());
    }
    if (locationId?.trim()) {
      params.set("filter.locationId", locationId.trim());
    }

    let query = params.toString();
    if (productId?.includes(",")) {
      query = query.replace(
        /filter\.productId=([^&]*)/,
        (_match, value: string) => `filter.productId=${value.replace(/%2C/gi, ",")}`
      );
    }
    let response: Response;
    try {
      response = await fetch(`${PRODUCTS_ENDPOINT}?${query}`, {
        method: "GET",
        cache: "no-cache",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8_000),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new KrogerPricingError(
        `Kroger Products API unavailable (${message})`,
        "network"
      );
    }

    if (!response.ok) {
      const body = (await response.text()).replace(/Bearer\s+\S+/gi, "Bearer [redacted]").slice(0, 500);
      throw new KrogerPricingError(
        `Kroger products request failed (${response.status})`,
        "http",
        response.status,
        body,
        krogerRateHeaders(response)
      );
    }

    const payload = (await response.json()) as ProductsResponse;
    return { products: payload.data ?? [], status: response.status };
  }

  private async searchCleanTerm(query: string, storeId?: string): Promise<CatalogProduct[]> {
    const rawPage = await this.fetchProductPayload(query, storeId);
    const raw = rawPage.products;
    const priced = raw
      .map((product) => toCatalogProduct(product, storeId))
      .filter((product): product is CatalogProduct => product !== null);

    if (priced.length > 0 || !storeId || raw.length === 0) {
      return priced;
    }

    const national = (await this.fetchProductPayload(query)).products;
    return national
      .map((product) => toCatalogProduct(product, storeId))
      .filter((product): product is CatalogProduct => product !== null);
  }

  /**
   * GET /v1/products?filter.term={term}&filter.locationId={id}&filter.limit=25
   * A Kroger UPC is looked up as the 13-digit product id first.
   * The term is brand plus the core name. A 400 retries once with a shorter term.
   * If that store returns catalog rows without prices, retries without a
   * location and uses nationalPrice so ordinary items still price.
   */
  async searchProducts(
    term: string,
    locationId?: string,
    lookup?: { upc?: string }
  ): Promise<CatalogProduct[]> {
    const storeId = locationId?.trim() || undefined;
    const cacheKey = `${term.trim().toLowerCase()}|${storeId ?? ""}|${lookup?.upc ?? ""}`;
    const cached = this.searchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.products.map((product) => ({ ...product }));
    }
    const inflight = this.searchInflight.get(cacheKey);
    if (inflight) {
      const products = await inflight;
      return products.map((product) => ({ ...product }));
    }
    const request = this.fetchSearchProducts(term, storeId, lookup).finally(() => {
      this.searchInflight.delete(cacheKey);
    });
    this.searchInflight.set(cacheKey, request);
    const products = await request;
    this.searchCache.set(cacheKey, { expiresAt: Date.now() + KROGER_SEARCH_CACHE_TTL_MS, products });
    while (this.searchCache.size > KROGER_SEARCH_CACHE_MAX) {
      const oldest = this.searchCache.keys().next().value;
      if (!oldest) break;
      this.searchCache.delete(oldest);
    }
    return products.map((product) => ({ ...product }));
  }

  private async fetchSearchProducts(
    term: string,
    storeId: string | undefined,
    lookup?: { upc?: string }
  ): Promise<CatalogProduct[]> {
    const productId = krogerProductIdForLookup(lookup?.upc);
    if (productId) {
      try {
        const byId = await this.productsById(productId, storeId);
        if (byId.products.length > 0) {
          return byId.products;
        }
      } catch (error) {
        if (error instanceof KrogerPricingError && (error.status === 401 || error.status === 403)) {
          throw error;
        }
      }
    }

    const query = buildKrogerSearchTerm(term);
    if (!query) {
      return [];
    }

    try {
      return await this.searchCleanTerm(query, storeId);
    } catch (error) {
      if (error instanceof KrogerPricingError && error.status === 400) {
        const shorter = shorterKrogerSearchTerm(term, query);
        if (shorter) {
          return await this.searchCleanTerm(shorter, storeId);
        }
      }
      if (error instanceof KrogerPricingError) {
        throw error;
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new KrogerPricingError(
        `Kroger Products API unavailable (${message})`,
        "network"
      );
    }
  }

  /**
   * One Products page for catalog ingestion.
   * `filter.limit` is capped at 200 (the maximum Kroger documents for
   * Locations pagination and the figure used by their product examples).
   * `returned` is the raw row count, including rows we cannot price, so
   * the crawler can tell a short page from a full one.
   */
  async searchProductsPage(input: {
    term: string;
    locationId?: string;
    start?: number;
    limit?: number;
    brand?: string;
  }): Promise<{ products: CatalogProduct[]; returned: number }> {
    const term = input.term.trim();
    if (!term) {
      return { products: [], returned: 0 };
    }
    const locationId = input.locationId?.trim() || undefined;
    const page = await this.fetchProductPayload(term, locationId, {
      start: input.start,
      limit: input.limit,
      brand: input.brand,
    });
    const products = page.products
      .map((product) => toCatalogProduct(product, locationId))
      .filter((product): product is CatalogProduct => product !== null);
    return { products, returned: page.products.length };
  }

  /**
   * GET /v1/products?filter.productId={id},{id}
   * Shopper batch lookup. Each id is turned into the configured
   * `KROGER_LOOKUP_FORMAT` once, then sent as that string.
   */
  async productsByIds(
    productIds: string[],
    locationId?: string
  ): Promise<{ products: CatalogProduct[]; returned: number }> {
    return this.fetchProductsByWireId(krogerProductIdList(productIds), locationId);
  }

  /**
   * GET /v1/products?filter.productId={id}
   * Shopper search. A raw UPC is normalized to the 13-digit no-check id.
   * Match and refresh do not use this. They call {@link productsByWireId}.
   */
  async productsById(
    productId: string,
    locationId?: string
  ): Promise<{ products: CatalogProduct[]; returned: number }> {
    const id = krogerRequestId(productId) ?? "";
    if (!/^\d{13}$/.test(id)) {
      return { products: [], returned: 0 };
    }
    return this.fetchProductsByWireId([id], locationId);
  }

  /**
   * GET /v1/products?filter.productId={id}
   * Sends the digits exactly as given. Match lookup uses this so a 12-digit
   * UPC-A or 14-digit GTIN is not rewritten back to the 13-digit no-check id.
   */
  async productsByWireId(
    productId: string,
    locationId?: string
  ): Promise<{ products: CatalogProduct[]; returned: number }> {
    const id = productId.replace(/\D/g, "");
    if (!/^\d{12,14}$/.test(id)) {
      return { products: [], returned: 0 };
    }
    return this.fetchProductsByWireId([id], locationId);
  }

  /**
   * GET /v1/products?filter.productId={id},{id}
   * Sends each id exactly as given. Refresh uses this.
   */
  async productsByWireIds(
    productIds: string[],
    locationId?: string
  ): Promise<{ products: CatalogProduct[]; returned: number }> {
    const ids: string[] = [];
    for (const raw of productIds) {
      const id = raw.replace(/\D/g, "");
      if (!/^\d{12,14}$/.test(id) || ids.includes(id)) continue;
      ids.push(id);
      if (ids.length >= 50) break;
    }
    return this.fetchProductsByWireId(ids, locationId);
  }

  private async fetchProductsByWireId(
    ids: string[],
    locationId?: string
  ): Promise<{ products: CatalogProduct[]; returned: number }> {
    if (ids.length === 0) {
      return { products: [], returned: 0 };
    }
    const storeId = locationId?.trim() || undefined;
    const page = await this.fetchProductPayload("", storeId, {
      productId: ids.join(","),
      limit: Math.max(ids.length, 5),
    });
    const products = page.products
      .map((product) => toCatalogProduct(product, storeId))
      .filter((product): product is CatalogProduct => product !== null);
    return { products, returned: page.products.length };
  }

  /**
   * GET /v1/products with the id or term exactly as given. Does not rewrite the id.
   * A 400 is a result, not an exception. The token stays on this process.
   */
  async probeProducts(input: { productId?: string; term?: string; locationId?: string }): Promise<{
    httpStatus: number;
    /** Which query parameter carried the value. A term is never sent as a product id. */
    query: "filter.productId" | "filter.term" | "";
    hits: Array<{ productId: string; upc: string; description: string; brand: string }>;
  }> {
    const term = (input.term || "").replace(/\s+/g, " ").trim().slice(0, 80);
    const productId = term ? "" : (input.productId?.replace(/\D/g, "") ?? "");
    if (!productId && !term) return { httpStatus: 0, query: "", hits: [] };
    const query = term ? "filter.term" : "filter.productId";
    let token: string;
    try {
      token = await this.getAccessToken();
    } catch {
      return { httpStatus: 0, query, hits: [] };
    }
    const params = new URLSearchParams({ "filter.limit": "5" });
    params.set(query, term || productId);
    const locationId = input.locationId?.trim();
    if (locationId) params.set("filter.locationId", locationId);
    const result = await this.probeGet(`${PRODUCTS_ENDPOINT}?${params.toString()}`, token);
    return { ...result, query };
  }

  /**
   * GET /v1/products/{id}. Optional filter.locationId. A 400 is a result.
   * The id is the digits Kroger already returned, not a barcode we derived.
   */
  async probeProductResource(productId: string, locationId?: string): Promise<{
    httpStatus: number;
    query: "GET /products/{id}";
    hits: Array<{ productId: string; upc: string; description: string; brand: string }>;
  }> {
    const id = productId.replace(/\D/g, "");
    if (!/^\d{8,14}$/.test(id)) return { httpStatus: 0, query: "GET /products/{id}", hits: [] };
    let token: string;
    try {
      token = await this.getAccessToken();
    } catch {
      return { httpStatus: 0, query: "GET /products/{id}", hits: [] };
    }
    const params = new URLSearchParams();
    const storeId = locationId?.trim();
    if (storeId) params.set("filter.locationId", storeId);
    const suffix = params.toString();
    const result = await this.probeGet(
      `${PRODUCTS_ENDPOINT}/${encodeURIComponent(id)}${suffix ? `?${suffix}` : ""}`,
      token
    );
    return { ...result, query: "GET /products/{id}" };
  }

  private async probeGet(
    url: string,
    token: string
  ): Promise<{ httpStatus: number; hits: Array<{ productId: string; upc: string; description: string; brand: string }> }> {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "GET",
        cache: "no-cache",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      return { httpStatus: 0, hits: [] };
    }
    if (!response.ok) {
      await response.text().catch(() => "");
      return { httpStatus: response.status, hits: [] };
    }
    const payload = (await response.json().catch(() => ({ data: [] }))) as ProductsResponse | { data?: KrogerProduct };
    const rows = Array.isArray(payload.data) ? payload.data : payload.data ? [payload.data] : [];
    const hits = rows
      .map((product) => ({
        productId: String(product.productId || "").replace(/\D/g, ""),
        upc: String(product.upc || product.productId || "").replace(/\D/g, ""),
        description: String(product.description || "").replace(/\s+/g, " ").trim().slice(0, 160),
        brand: String(product.brand || "").replace(/\s+/g, " ").trim().slice(0, 80),
      }))
      .filter((hit) => hit.productId || hit.upc || hit.description);
    return { httpStatus: response.status, hits };
  }

  /** GET /v1/locations/{id}. valid is true only for HTTP 200. */
  async probeLocation(locationId: string): Promise<{ httpStatus: number; valid: boolean }> {
    const id = locationId.trim();
    if (!id) return { httpStatus: 0, valid: false };
    let token: string;
    try {
      token = await this.getAccessToken();
    } catch {
      return { httpStatus: 0, valid: false };
    }
    let response: Response;
    try {
      response = await fetch(`${LOCATIONS_ENDPOINT}/${encodeURIComponent(id)}`, {
        method: "GET",
        cache: "no-cache",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      return { httpStatus: 0, valid: false };
    }
    if (!response.ok) {
      await response.text().catch(() => "");
      return { httpStatus: response.status, valid: false };
    }
    await response.text().catch(() => "");
    return { httpStatus: response.status, valid: true };
  }
}

export const krogerService = new KrogerService();
