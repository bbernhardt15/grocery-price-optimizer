import { Router, Request, Response } from "express";
import { DEPARTMENTS } from "../catalog/departments";
import {
  browseCatalog,
  coverageFlags,
  getBrowseProduct,
  suggestCatalog,
} from "../catalog/service";
import { catalogCoverage } from "../catalog/coverage";
import { restrictReleaseBanners, restrictReleaseCoverage } from "../catalog/releaseStores";
import type { BrowseSort, SizeClass } from "../catalog/types";
import { noteShopperZip } from "../ingest/runner";
import { flippConsumerEnabled, listWeeklyAdBanners } from "../pricing/flipp/client";
import { captureServerException, clientGone, isBenignClientDisconnect } from "../observability/sentry";
import { lookupCatalogBarcode } from "../catalog/barcodeLookup";
import { requirePlanZip } from "../serviceArea";

const router = Router();
const BROWSE_PAGE_FRESH_MS = 5 * 60_000;
const BROWSE_PAGE_STALE_MS = 20 * 60_000;
const browsePageCache = new Map<string, { freshUntil: number; staleUntil: number; body: unknown; inflight?: Promise<unknown> }>();

export function resetBrowsePageCache(): void {
  browsePageCache.clear();
}

function browsePageHasLiveRows(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const page = body as { items?: unknown[]; total?: number };
  return Array.isArray(page.items) && page.items.length > 0;
}

function shouldCacheBrowsePage(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const page = body as { items?: unknown[]; total?: number };
  const items = Array.isArray(page.items) ? page.items.length : 0;
  const total = Number(page.total ?? 0);
  if (items === 0 && total > 0) return false;
  return true;
}

function sendBrowseJson(req: Request, res: Response, body: unknown, status = 200): void {
  if (clientGone(req, res)) return;
  try {
    res.status(status).json(body);
  } catch (error) {
    if (!isBenignClientDisconnect(error)) throw error;
  }
}

function browseCacheKey(req: Request, zipCode: string): string {
  return [
    zipCode,
    String(req.query.department ?? "all"),
    String(req.query.q ?? req.query.query ?? ""),
    String(req.query.cursor ?? "0"),
    String(req.query.sort ?? "relevance"),
    String(req.query.limit ?? "24"),
    String(req.query.subcategory ?? ""),
    String(req.query.store ?? ""),
    String(req.query.brand ?? ""),
    String(req.query.onSale ?? ""),
    String(req.query.storeBrand ?? ""),
    String(req.query.minPrice ?? ""),
    String(req.query.maxPrice ?? ""),
    String(req.query.size ?? req.query.sizeClass ?? ""),
  ].join("|");
}

const SORTS = new Set<BrowseSort>(["relevance", "price", "unitPrice", "name", "onSale"]);
const SIZE_CLASSES = new Set<SizeClass>(["any", "small", "standard", "bulk"]);

function readNumber(value: unknown): number | undefined {
  if (value === undefined || value === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function flag(value: unknown): boolean {
  return value === true || value === "1" || value === "true" || value === "on";
}

/** Store prices, offers, and store status require an in-area ZIP. */
function takeZip(value: unknown, res: Response): string | undefined {
  const decision = requirePlanZip(value === "" ? undefined : value);
  if (!decision.ok) {
    res.status(decision.status).json({
      error: decision.error,
      ...(decision.status === 422 ? { code: decision.code } : {}),
    });
    return undefined;
  }
  return decision.zip;
}

const DEPT_COLORS: Record<string, string> = {
  produce: "#2f7d45",
  "dairy-eggs": "#1f6f8a",
  "meat-seafood": "#9a3b3b",
  bakery: "#b86a2d",
  deli: "#8a4b2f",
  pantry: "#8a6a2b",
  frozen: "#3d6f9a",
  snacks: "#b45309",
  beverages: "#0f766e",
  breakfast: "#a16207",
  baby: "#7c5cbf",
  household: "#3f6212",
  "personal-care": "#9d174d",
  pet: "#57534e",
  other: "#57534e",
};

router.get("/catalog/departments", (_req, res) => {
  res.json({
    departments: DEPARTMENTS.map((department) => ({
      id: department.id,
      name: department.name,
      subcategories: department.subcategories,
      ...(department.generalMerchandise ? { generalMerchandise: true } : {}),
    })),
  });
});

router.get("/catalog/coverage", async (req, res) => {
  const zipCode = takeZip(req.query.zip ?? req.query.zipCode, res);
  if (!zipCode) return;
  let weeklyAdBanners: Awaited<ReturnType<typeof listWeeklyAdBanners>> | undefined;
  let weeklyAdWarning: string | undefined;
  if (zipCode && flippConsumerEnabled()) {
    try {
      weeklyAdBanners = await listWeeklyAdBanners(zipCode);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      weeklyAdBanners = [];
      weeklyAdWarning = `Weekly-ad banner list failed: ${message}`;
    }
  }
  res.json({
    stores: restrictReleaseCoverage(catalogCoverage(coverageFlags())),
    ...(zipCode ? { zip: zipCode, weeklyAdBanners: restrictReleaseBanners(weeklyAdBanners ?? []) } : {}),
    ...(weeklyAdWarning ? { warning: weeklyAdWarning } : {}),
  });
});

router.get("/catalog/placeholder.svg", (req, res) => {
  const departmentId = String(req.query.d ?? "other");
  const title = String(req.query.t ?? "Grocery")
    .replace(/[<>&"]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 42);
  const color = DEPT_COLORS[departmentId] ?? DEPT_COLORS.other;
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.slice(0, 1).toUpperCase())
    .join("");
  const words = title.split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > 18 && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  const shown = lines.slice(0, 2);
  if (lines.length > 2) shown[1] = `${shown[1].replace(/\s+\S*$/, "")}…`;
  const titleSvg = shown
    .map((line, index) => `<text x="160" y="${shown.length === 1 ? 186 : 176 + index * 22}" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="18" fill="#fffdf8">${line}</text>`)
    .join("");
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" role="img" aria-label="${title}">
  <rect width="320" height="240" rx="28" fill="${color}"/>
  <circle cx="160" cy="104" r="48" fill="rgba(255,253,248,0.16)"/>
  <text x="160" y="118" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="36" font-weight="700" fill="#fffdf8">${initials}</text>
  ${titleSvg}
</svg>`);
});

router.get("/catalog/barcode", async (req, res) => {
  const zipCode = takeZip(req.query.zip ?? req.query.zipCode, res);
  if (!zipCode) return;
  const result = await lookupCatalogBarcode(req.query.upc ?? req.query.barcode);
  if ("error" in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({
    upc: result.upc,
    key: result.key,
    zip: zipCode,
    products: result.products,
  });
});

router.get("/catalog/suggest", async (req, res) => {
  const zipCode = takeZip(req.query.zip ?? req.query.zipCode, res);
  if (!zipCode) return;
  const query = String(req.query.q ?? req.query.query ?? "").trim();
  if (!query) {
    res.json({ suggestions: [] });
    return;
  }
  const limit = readNumber(req.query.limit) ?? 8;
  const suggestions = await suggestCatalog(query, limit);
  res.json({
    suggestions: suggestions.map((product) => {
      const variants = "variants" in product && Array.isArray(product.variants) ? product.variants : [];
      const flavors = "flavors" in product && Array.isArray(product.flavors) ? product.flavors : [];
      const familyName = "familyName" in product && typeof product.familyName === "string" ? product.familyName : product.name;
      const variantLabel = "variantLabel" in product && typeof product.variantLabel === "string" ? product.variantLabel : product.sizeLabel;
      const sizeLabel =
        flavors.length > 1 ? `${flavors.length} flavors` : variants.length > 1 ? `${variants.length} sizes` : variantLabel;
      return {
        id: product.id,
        name: familyName,
        brand: product.brand,
        departmentId: product.departmentId,
        departmentName: product.departmentName,
        sizeLabel,
        imageUrl: product.imageUrls[0],
        bestPrice: product.bestOffer.price,
        bestStore: product.bestOffer.storeName,
        storeBrand: product.storeBrand,
        ...(flavors.length > 1 ? { flavorCount: flavors.length } : {}),
        ...(variants.length > 1 ? { variantCount: variants.length } : {}),
      };
    }),
  });
});

const BROWSE_RESPONSE_CAP = 180_000;

function slimBrowseItem(item: unknown): unknown {
  if (!item || typeof item !== "object") return item;
  const row = item as { variants?: unknown[]; imageUrls?: unknown[]; gaps?: unknown[] };
  const variants = Array.isArray(row.variants) ? row.variants.slice(0, 4) : row.variants;
  return {
    ...row,
    ...(Array.isArray(row.imageUrls) ? { imageUrls: row.imageUrls.slice(0, 1) } : {}),
    ...(Array.isArray(variants)
      ? {
          variants: variants.map((variant) => {
            if (!variant || typeof variant !== "object") return variant;
            const sized = variant as { imageUrls?: unknown[]; gaps?: unknown[] };
            return {
              ...sized,
              ...(Array.isArray(sized.imageUrls) ? { imageUrls: sized.imageUrls.slice(0, 1) } : {}),
              gaps: [],
            };
          }),
        }
      : {}),
    gaps: [],
  };
}

function capBrowsePage<T extends { items?: unknown[] }>(page: T): T {
  let items = page.items || [];
  let body: T = page;
  let encoded = JSON.stringify(body);
  if (encoded.length <= BROWSE_RESPONSE_CAP) return body;
  items = items.slice(0, 24).map((item) => slimBrowseItem(item));
  body = { ...page, items };
  encoded = JSON.stringify(body);
  while (encoded.length > BROWSE_RESPONSE_CAP && items.length > 0) {
    items = items.slice(0, Math.max(0, items.length - 1));
    body = { ...page, items };
    encoded = JSON.stringify(body);
  }
  return body;
}

router.get("/catalog/browse", async (req, res) => {
  const zipCode = takeZip(req.query.zip ?? req.query.zipCode, res);
  if (!zipCode) return;
  if (zipCode) {
    void noteShopperZip(zipCode).catch(() => undefined);
  }
  const sortRaw = String(req.query.sort ?? "");
  const sizeRaw = String(req.query.size ?? req.query.sizeClass ?? "");
  const cacheKey = browseCacheKey(req, zipCode);
  const cachedPage = browsePageCache.get(cacheKey);
  const now = Date.now();
  const browseRequest = {
    ...(req.query.q || req.query.query ? { query: String(req.query.q ?? req.query.query) } : {}),
    ...(req.query.department ? { departmentId: String(req.query.department) } : {}),
    ...(req.query.subcategory ? { subcategory: String(req.query.subcategory) } : {}),
    ...(req.query.store ? { store: String(req.query.store) } : {}),
    ...(req.query.brand ? { brand: String(req.query.brand) } : {}),
    ...(flag(req.query.onSale) ? { onSale: true } : {}),
    ...(flag(req.query.storeBrand) ? { storeBrand: true } : {}),
    ...(readNumber(req.query.minPrice) !== undefined ? { minPrice: readNumber(req.query.minPrice) } : {}),
    ...(readNumber(req.query.maxPrice) !== undefined ? { maxPrice: readNumber(req.query.maxPrice) } : {}),
    ...(SIZE_CLASSES.has(sizeRaw as SizeClass) ? { sizeClass: sizeRaw as SizeClass } : {}),
    ...(SORTS.has(sortRaw as BrowseSort) ? { sort: sortRaw as BrowseSort } : {}),
    ...(readNumber(req.query.limit) !== undefined ? { limit: readNumber(req.query.limit) } : {}),
    ...(req.query.cursor ? { cursor: String(req.query.cursor) } : {}),
    ...(zipCode ? { zipCode } : {}),
  };
  const refreshPage = async () => {
    const page = await browseCatalog(browseRequest);
    const body = capBrowsePage(page);
    const previous = browsePageCache.get(cacheKey)?.body as { catalogSource?: string } | undefined;
    const nextSource = (body as { catalogSource?: string }).catalogSource;
    if (previous?.catalogSource === "database" && nextSource === "demo") {
      return previous;
    }
    if (shouldCacheBrowsePage(body)) {
      browsePageCache.set(cacheKey, {
        freshUntil: Date.now() + BROWSE_PAGE_FRESH_MS,
        staleUntil: Date.now() + BROWSE_PAGE_STALE_MS,
        body,
      });
    } else {
      browsePageCache.delete(cacheKey);
    }
    if (browsePageCache.size > 200) {
      const oldest = browsePageCache.keys().next().value;
      if (oldest) browsePageCache.delete(oldest);
    }
    return body;
  };
  if (cachedPage && cachedPage.freshUntil > now && (browsePageHasLiveRows(cachedPage.body) || shouldCacheBrowsePage(cachedPage.body))) {
    res.setHeader("Cache-Control", "private, max-age=30");
    sendBrowseJson(req, res, cachedPage.body);
    return;
  }
  if (cachedPage && cachedPage.staleUntil > now && (browsePageHasLiveRows(cachedPage.body) || shouldCacheBrowsePage(cachedPage.body))) {
    if (!cachedPage.inflight) {
      cachedPage.inflight = refreshPage()
        .catch(() => cachedPage.body)
        .finally(() => {
          const current = browsePageCache.get(cacheKey);
          if (current) current.inflight = undefined;
        });
    }
    res.setHeader("Cache-Control", "private, max-age=30");
    sendBrowseJson(req, res, cachedPage.body);
    return;
  }
  try {
    const body = await refreshPage();
    res.setHeader("Cache-Control", "private, max-age=30");
    sendBrowseJson(req, res, body);
  } catch (error) {
    if (clientGone(req, res) || isBenignClientDisconnect(error)) return;
    captureServerException(error);
    const message = error instanceof Error ? error.message : String(error);
    sendBrowseJson(req, res, { error: `Catalog browse failed: ${message}` }, 500);
  }
});

router.get("/catalog/products/:id", async (req, res) => {
  const zipCode = takeZip(req.query.zip ?? req.query.zipCode, res);
  if (!zipCode) return;
  const product = await getBrowseProduct(req.params.id);
  if (!product) {
    res.status(404).json({ error: "Product not found in the catalog." });
    return;
  }
  res.json({ product });
});

export default router;
