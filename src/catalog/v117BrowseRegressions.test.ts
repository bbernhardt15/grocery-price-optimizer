import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app";
import {
  browseCatalog,
  resetBrowseMemoryCache,
  setBrowseHydrationScrambleForTests,
} from "./service";
import { isEverydayStapleProduct, sortProducts } from "./browse";
import { browseDepartment, mapToDepartment } from "./departments";
import { stripPromoTags } from "./groceryScope";
import { CatalogMaster, CatalogOffer } from "../ingest/models";
import { resetBrowsePageCache } from "../routes/browseCatalog";
import type { BrowseProduct, CatalogOffer as Offer } from "./types";

function offer(price: number): Offer {
  return { storeName: "Kroger", price, onSale: false, availability: "in_stock", priceSource: "live" };
}

function product(
  id: string,
  name: string,
  departmentId: string,
  brand = "Brand",
  catalogName?: string
): BrowseProduct & { catalogName?: string } {
  return {
    id,
    name,
    brand,
    imageUrls: [],
    departmentId,
    departmentName: departmentId,
    storeBrand: false,
    offers: [offer(2.49)],
    bestOffer: offer(2.49),
    ...(catalogName ? { catalogName } : {}),
  };
}

describe("v117 live browse regressions", () => {
  let memory: MongoMemoryServer;
  let server: http.Server | undefined;
  let origin = "";
  const previousDbFirst = process.env.CATALOG_DB_FIRST;
  const previousSeedZips = process.env.CATALOG_SEED_ZIPS;

  before(async () => {
    process.env.CATALOG_DB_FIRST = "true";
    process.env.CATALOG_SEED_ZIPS = "45103";
    memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
    await CatalogMaster.createIndexes();
    await CatalogOffer.createIndexes();
    const now = new Date("2026-12-25T12:00:00.000Z");
    const masters: Array<Record<string, unknown>> = [];
    const offers: Array<Record<string, unknown>> = [];

    const staples = [
      ["69389010211", "00069389010211", "2% Milk", "dairy-eggs", "Kroger"],
      ["81547301033", "00081547301033", "Whole Milk", "dairy-eggs", "Horizon"],
      ["4011", "0000000004011", "Bananas", "produce", "Fresh"],
      ["11110900001", "0001110900001", "Large Eggs", "dairy-eggs", "Kroger"],
      ["23094690000", "0023094690000", "Chicken Breast", "meat-seafood", "Kroger"],
      ["11110900002", "0001110900002", "Bread", "bakery", "Kroger"],
      ["11110900003", "0001110900003", "Butter", "dairy-eggs", "Kroger"],
      ["11110900004", "0001110900004", "Cheddar Cheese", "dairy-eggs", "Kroger"],
      ["11110900005", "0001110900005", "Gala Apples", "produce", "Fresh"],
    ] as const;
    for (const [key, upc, name, departmentId, brand] of staples) {
      masters.push({ key, upc, name, brand, departmentId, lastSeenAt: now, status: "active", outOfScope: false });
      offers.push({
        productKey: key,
        storeName: "Kroger",
        price: 2.49,
        zip: "45103",
        locationId: "01400468",
        lastSeenAt: now,
        status: "active",
        priceSource: "live",
        outOfScope: false,
        retailerItemId: upc,
      });
    }

    const decoys = [
      ["2100062566", "0002100062566", "Kraft Deli Deluxe 2% Milk American Cheese Slices", "dairy-eggs", "Kraft"],
      ["1115050679", "0001115050679", "Roundy's 2% Milk Four Cheese Mexican Blend Shredded Cheese", "dairy-eggs", "Roundy's"],
      ["9990097241", "0009990097241", "100 Grand Fun Size Rich Caramel Milk Chocolate Crispy Crunchies", "snacks", "100 Grand"],
      ["4000042208", "0004000042208", "3 Musketeers Candy Milk Chocolate Bar", "snacks", "3 Musketeers"],
      ["7208407150", "0007208407150", "Albert's Milk Chocolate Advent Calendar", "snacks", "Albert's"],
      ["4118600041", "0004118600041", "Andes Creme de Menthe Thin Mints Contains Milk", "snacks", "Andes"],
      ["83945600562", "0083945600562", "Baci Perugina Milk Chocolate Truffles Candy", "snacks", "Perugina"],
      ["79357318486", "0079357318486", "Belle+Bella Non-Dairy Vegan Yogurt Starter Mix with any Milk", "dairy-eggs", "Belle Bella"],
      ["3997811520", "0003997811520", "Bob's Red Mill Nonfat Dry Milk Powder", "pantry", "Bob's Red Mill"],
      ["7684000228", "0007684000228", "Ben & Jerry's Non-Dairy Milk & Frozen Dessert", "frozen", "Ben & Jerry's"],
      ["84031550103", "0084031550103", "Billie All Day Womens Deodorant Stick Lavender Milk", "personal-care", "Billie"],
      ["85001756509", "0085001756509", "1836 Farms 2% Coffee Milk", "beverages", "1836 Farms"],
      ["85001756508", "0085001756508", "1836 Farms 2% Strawberry Milk", "dairy-eggs", "1836 Farms"],
      ["marshal-ghee", "", "Amul Ghee MADE FROM PURE COW MILK", "dairy-eggs", "Marshal Wallet"],
      ["doubleq", "0001111000001", "Double Q Wild Caught Alaskan Pink Salmon", "meat-seafood", 'Double \\"Q\\"'],
    ] as const;
    for (const [key, upc, name, departmentId, brand] of decoys) {
      masters.push({
        key,
        ...(upc ? { upc } : {}),
        name,
        brand,
        departmentId,
        lastSeenAt: now,
        status: "active",
        outOfScope: false,
      });
      offers.push({
        productKey: key,
        storeName: "Walmart",
        price: 3.19,
        zip: "45103",
        lastSeenAt: now,
        status: "active",
        priceSource: "live",
        outOfScope: false,
      });
    }

    const aisles = [
      ["meat-seafood", "Pork Chop Pack", 40],
      ["pantry", "Canned Black Beans", 40],
      ["frozen", "Frozen Pizza", 40],
      ["produce", "Honeycrisp Bag", 40],
    ] as const;
    for (const [departmentId, label, count] of aisles) {
      for (let index = 0; index < count; index += 1) {
        const upc = String(300000000000 + ["meat-seafood", "pantry", "frozen", "produce"].indexOf(departmentId) * 1000 + index).padStart(13, "0");
        const key = `${departmentId}-${upc}`;
        masters.push({
          key,
          upc,
          name: `${label} ${index}`,
          brand: `Brand${index}`,
          departmentId,
          lastSeenAt: now,
          status: "active",
          outOfScope: false,
        });
        offers.push({
          productKey: key,
          storeName: "Kroger",
          price: 4.49,
          zip: index === 0 ? "45102" : "45103",
          locationId: index === 0 ? "01400999" : "01400468",
          lastSeenAt: now,
          status: "active",
          priceSource: "live",
          outOfScope: false,
          retailerItemId: upc,
        });
      }
    }

    await CatalogMaster.insertMany(masters);
    await CatalogOffer.insertMany(offers);

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    setBrowseHydrationScrambleForTests(false);
    resetBrowseMemoryCache();
    resetBrowsePageCache();
    if (previousDbFirst === undefined) delete process.env.CATALOG_DB_FIRST;
    else process.env.CATALOG_DB_FIRST = previousDbFirst;
    if (previousSeedZips === undefined) delete process.env.CATALOG_SEED_ZIPS;
    else process.env.CATALOG_SEED_ZIPS = previousSeedZips;
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await mongoose.disconnect();
    await memory.stop();
  });

  it("fills department pages for limit 12, 23, and 24", async () => {
    resetBrowseMemoryCache();
    resetBrowsePageCache();
    for (const departmentId of ["meat-seafood", "pantry", "frozen", "produce"] as const) {
      for (const limit of [12, 23, 24]) {
        const page = await browseCatalog({ zipCode: "45102", departmentId, sort: "relevance", limit });
        assert.equal(page.catalogSource, "database", departmentId);
        assert.ok(page.total >= limit, `${departmentId} total ${page.total}`);
        assert.equal(page.items.length, limit, `${departmentId} limit=${limit} filled ${page.items.length}`);
        assert.equal(page.items.length === 0 && page.total > 0, false);
      }
    }
  });

  it("keeps frozen page-1 cursor on the 24-item boundary", async () => {
    resetBrowseMemoryCache();
    const first = await browseCatalog({ zipCode: "45102", departmentId: "frozen", sort: "relevance", limit: 24 });
    assert.equal(first.items.length, 24);
    assert.equal(first.nextCursor, "24");
    const second = await browseCatalog({
      zipCode: "45102",
      departmentId: "frozen",
      sort: "relevance",
      limit: 24,
      cursor: "24",
    });
    assert.ok(second.items.length > 0);
    const overlap = first.items.filter((item) => second.items.some((other) => other.id === item.id));
    assert.equal(overlap.length, 0, overlap.map((item) => item.name).join(" | "));
  });

  it("never returns or caches a 0-item page when hydration keys are scrambled", async () => {
    resetBrowseMemoryCache();
    resetBrowsePageCache();
    setBrowseHydrationScrambleForTests(true);
    const page = await browseCatalog({
      zipCode: "45102",
      departmentId: "meat-seafood",
      sort: "relevance",
      limit: 12,
    });
    assert.ok(page.total > 0);
    assert.ok(page.items.length > 0, "scrambled hydration returned an empty meat page");
    const response = await fetch(`${origin}/api/catalog/browse?zip=45102&department=pantry&limit=12&sort=relevance`);
    assert.equal(response.status, 200);
    const body = (await response.json()) as { items: unknown[]; total: number; nextCursor: string | null };
    assert.ok(body.total > 0);
    assert.ok(body.items.length > 0, "cached empty pantry page");
    setBrowseHydrationScrambleForTests(false);
  });

  it("opens Shop All with interleaved staples and ranks false friends below them", async () => {
    resetBrowseMemoryCache();
    const page = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24 });
    const names = page.items.map((item) => `${item.catalogName ?? ""} ${item.name}`);
    const lead = names.slice(0, 12).join(" | ");
    for (const needle of [/2%\s+milk/i, /whole\s+milk/i, /banana/i, /eggs/i, /chicken breast/i, /bread/i, /butter/i, /cheddar/i, /gala apples|apples/i]) {
      assert.ok(
        names.slice(0, 12).some((name) => needle.test(name)),
        `missing staple ${needle} in ${lead}`
      );
    }
    assert.equal(isEverydayStapleProduct(product("strawberry", "1836 Farms Milk", "dairy-eggs", "1836 Farms", "1836 Farms 2% Strawberry Milk")), false);
    assert.equal(isEverydayStapleProduct(product("ghee", "Amul Ghee MADE FROM PURE COW MILK", "dairy-eggs", "Amul")), false);
    const stapleIndex = (pattern: RegExp) => names.findIndex((name) => pattern.test(name));
    const milkAt = Math.min(
      ...[stapleIndex(/2%\s+milk/i), stapleIndex(/whole\s+milk/i)].filter((index) => index >= 0)
    );
    const bananaAt = stapleIndex(/banana/i);
    const falseFriends = [
      /cheese slices/i,
      /shredded cheese/i,
      /100 grand/i,
      /3 musketeers/i,
      /advent calendar/i,
      /andes/i,
      /truffle/i,
      /yogurt starter/i,
      /dry milk powder/i,
      /frozen dessert/i,
      /deodorant|billie/i,
      /coffee milk/i,
      /strawberry milk/i,
      /ghee/i,
    ];
    for (const friend of falseFriends) {
      const at = stapleIndex(friend);
      if (at < 0) continue;
      assert.ok(at > milkAt, `${friend} ranked at ${at} before milk ${milkAt} in ${names.join(" | ")}`);
      assert.ok(at > bananaAt, `${friend} ranked at ${at} before bananas ${bananaAt}`);
    }
    assert.equal(isEverydayStapleProduct(product("kraft", "Kraft Milk", "dairy-eggs", "Kraft", "Kraft Deli Deluxe 2% Milk American Cheese Slices")), false);
    assert.equal(isEverydayStapleProduct(product("grand", "100 Grand Fun Size Rich Caramel Milk Chocolate Crispy Crunchies", "snacks", "100 Grand")), false);
    assert.equal(isEverydayStapleProduct(product("billie", "Billie Milk", "personal-care", "Billie", "Billie Deodorant Lavender Milk")), false);
    const ranked = sortProducts(
      [
        product("grand", "100 Grand Fun Size Rich Caramel Milk Chocolate Crispy Crunchies", "snacks"),
        product("bananas", "Bananas", "produce"),
        product("milk", "2% Milk", "dairy-eggs"),
      ],
      "relevance"
    );
    assert.equal(ranked[0]?.id, "milk");
    assert.ok(ranked.findIndex((item) => item.id === "bananas") < ranked.findIndex((item) => item.id === "grand"));
  });

  it("strips escaped brand quotes and keeps inch marks", () => {
    assert.equal(stripPromoTags('Double \\"Q\\"'), "Double Q");
    assert.equal(stripPromoTags('Double \"Q\"'), "Double Q");
    assert.equal(stripPromoTags('"JIFFY"'), "JIFFY");
    assert.equal(stripPromoTags('6" sub roll'), '6" sub roll');
    assert.equal(stripPromoTags('6" Sub Roll'), '6" Sub Roll');
  });

  it("refiles Campbell's Chunky Soup to pantry", () => {
    assert.equal(
      mapToDepartment(["Meat & Seafood"], "Case of 12 Campbell's Chunky Soup Chicken and Dumplings").departmentId,
      "pantry"
    );
    assert.equal(
      browseDepartment(["Meat & Seafood"], "Campbell's Chunky Soup Chicken and Dumplings", "meat-seafood"),
      "pantry"
    );
  });

  it("returns cleaned Double Q on browse cards", async () => {
    resetBrowseMemoryCache();
    const meat = await browseCatalog({
      zipCode: "45102",
      departmentId: "meat-seafood",
      query: "salmon",
      sort: "relevance",
      limit: 24,
    });
    const salmon = meat.items.find((item) => /salmon/i.test(item.name));
    assert.ok(salmon);
    assert.equal(salmon?.brand, "Double Q");
    assert.equal(meat.facets.brands.some((brand) => /["\\]/.test(brand)), false);
  });
});
