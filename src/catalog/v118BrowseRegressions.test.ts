import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import {
  browseCatalog,
  resetBrowseMemoryCache,
  setBrowseHydrationDropReleaseNameForTests,
  setBrowseHydrationScrambleForTests,
} from "./service";
import { isEverydayStapleProduct, sortProducts } from "./browse";
import { stripPromoTags } from "./groceryScope";
import { CatalogMaster, CatalogOffer } from "../ingest/models";
import { setBrowseOfferReadsEmptyForTests } from "../ingest/readStore";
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

describe("v118 live browse regressions", () => {
  let memory: MongoMemoryServer;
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
      ["kroger-2pct", "0001111000101", "Kroger 2% Reduced Fat Milk", "dairy-eggs", "Kroger", "1 gal"],
      ["kroger-whole", "0001111000102", "Kroger Whole Milk", "dairy-eggs", "Kroger", "1 gal"],
      ["alta-milk", "0001111000103", "Alta Dena Milk", "dairy-eggs", "Alta Dena", "0.5 gal"],
      ["1836-milk", "0001111000104", "1836 Farms Milk", "dairy-eggs", "1836 Farms", "1 gal"],
      ["bananas", "0000000004011", "Bananas", "produce", "Fresh", "1 bunch"],
      ["baby-bananas", "0000000004234", "Baby Bananas", "produce", "Fresh", "1 bunch"],
      ["eggs-12", "0001111000105", "Kroger Grade A Large Eggs", "dairy-eggs", "Kroger", "12 ct"],
      ["amish-eggs", "0001111000106", "Amish Country Cage-Free Large Brown Organic Eggs", "dairy-eggs", "Amish Country", "12 ct"],
      ["chicken", "0001111000107", "Boneless Skinless Chicken Breast", "meat-seafood", "Kroger", "1 lb"],
      ["bbq-chicken", "0001111000108", "AdapTable Meals Kansas City Style BBQ Chicken Breast Filets", "meat-seafood", "AdapTable", "12 oz"],
      ["bread", "0001111000109", "Kroger Sandwich Bread", "bakery", "Kroger", "20 oz"],
      ["focaccia", "0001111000110", "ACE Bakery Cheddar Onion Focaccia Bread Loaf", "bakery", "ACE Bakery", "1 loaf"],
      ["butter", "0001111000111", "Kroger Unsalted Butter", "dairy-eggs", "Kroger", "16 oz"],
      ["apple-butter", "0001111000112", "Applecreek Apple Butter", "dairy-eggs", "Applecreek", "16 oz"],
      ["cheddar", "0001111000113", "Kroger Sharp Cheddar Block", "dairy-eggs", "Kroger", "8 oz"],
      ["sargento", "0001111000114", ". Sargento Off the Block Traditional Cut Extra Sharp Cheddar Natural Cheese Shreds", "dairy-eggs", "Sargento", "8 oz"],
      ["gala", "0001111000115", "Gala Apples", "produce", "Fresh", "3 lb"],
      ["caramel-apple", "0001111000116", "Affy Tapple Caramel Apples with Peanuts", "produce", "Affy Tapple", "3 ct"],
      ["kraft-singles", "0002100062566", "Kraft Singles 2% Milk American Cheese Slices", "dairy-eggs", "Kraft", "16 ct"],
      ["dr-teals", "0001111000117", "Dr Teal's Milk Protein Epsom Salt Soak", "dairy-eggs", "Dr Teal's", "3 lb"],
    ] as const;
    for (const [key, upc, name, departmentId, brand, size] of staples) {
      masters.push({ key, upc, name, brand, size, departmentId, lastSeenAt: now, status: "active", outOfScope: false });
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

    for (let index = 0; index < 30; index += 1) {
      const upc = String(400000000000 + index).padStart(13, "0");
      const key = `drop-${upc}`;
      masters.push({
        key,
        upc,
        name: `DropWin ${["Apple Sauce", "Pasta Sauce", "Black Beans", "Tomato Soup", "Peanut Butter", "Grape Jelly", "Olive Oil", "White Rice", "Pinto Beans", "Chicken Broth"][index % 10]} ${index}`,
        brand: `DropWin${index}`,
        departmentId: "pantry",
        lastSeenAt: now,
        status: "active",
        outOfScope: false,
      });
      offers.push({
        productKey: key,
        storeName: "Kroger",
        price: 1.29,
        zip: "45103",
        lastSeenAt: now,
        status: "active",
        priceSource: "live",
        outOfScope: false,
      });
    }
    for (const departmentId of ["meat-seafood", "pantry", "frozen", "produce"] as const) {
      for (let index = 0; index < 40; index += 1) {
        const upc = String(500000000000 + ["meat-seafood", "pantry", "frozen", "produce"].indexOf(departmentId) * 1000 + index).padStart(13, "0");
        const key = `${departmentId}-${upc}`;
        masters.push({
          key,
          upc,
          name: `${departmentId} staple row ${index}`,
          brand: `Brand${index}`,
          departmentId,
          lastSeenAt: now,
          status: "active",
          outOfScope: false,
        });
        offers.push({
          productKey: key,
          storeName: "Kroger",
          price: 3.49,
          zip: "45103",
          lastSeenAt: now,
          status: "active",
          priceSource: "live",
          outOfScope: false,
        });
      }
    }

    await CatalogMaster.insertMany(masters);
    await CatalogOffer.insertMany(offers);
  });

  after(async () => {
    setBrowseHydrationScrambleForTests(false);
    setBrowseHydrationDropReleaseNameForTests(null);
    setBrowseOfferReadsEmptyForTests(0);
    resetBrowseMemoryCache();
    if (previousDbFirst === undefined) delete process.env.CATALOG_DB_FIRST;
    else process.env.CATALOG_DB_FIRST = previousDbFirst;
    if (previousSeedZips === undefined) delete process.env.CATALOG_SEED_ZIPS;
    else process.env.CATALOG_SEED_ZIPS = previousSeedZips;
    await mongoose.disconnect();
    await memory.stop();
  });

  it("retries a cold hydration after the first offer read returns empty", async () => {
    resetBrowseMemoryCache();
    setBrowseOfferReadsEmptyForTests(1);
    const page = await browseCatalog({ zipCode: "45102", departmentId: "meat-seafood", sort: "relevance", limit: 24 });
    assert.ok(page.total >= 24, `total ${page.total}`);
    assert.equal(page.items.length, 24, `cold retry filled ${page.items.length}`);
    assert.equal(page.items.length === 0 && page.total > 0, false);
  });

  it("fills limit 12 and 23 cold department pages", async () => {
    resetBrowseMemoryCache();
    for (const limit of [12, 23]) {
      for (const departmentId of ["meat-seafood", "pantry", "frozen", "produce"] as const) {
        const page = await browseCatalog({ zipCode: "45102", departmentId, sort: "relevance", limit });
        assert.equal(page.items.length, limit, `${departmentId} limit=${limit} filled ${page.items.length} of ${page.total}`);
      }
    }
  });

  it("rematches upc: hydrated tiles to ranked master keys", async () => {
    resetBrowseMemoryCache();
    setBrowseHydrationScrambleForTests(true);
    const page = await browseCatalog({ zipCode: "45102", departmentId: "frozen", sort: "relevance", limit: 24 });
    assert.ok(page.total > 0);
    assert.ok(page.items.length > 0, "upc/masterKey mismatch returned an empty frozen page");
    setBrowseHydrationScrambleForTests(false);
  });

  it("advances past a window dropped by restrictReleaseTile", async () => {
    resetBrowseMemoryCache();
    setBrowseHydrationDropReleaseNameForTests(/DropWin/i);
    const page = await browseCatalog({ zipCode: "45102", departmentId: "pantry", sort: "relevance", limit: 24 });
    assert.ok(page.total > 24, `pantry total ${page.total}`);
    assert.equal(page.items.length, 24, `advanced fill ${page.items.length}`);
    assert.equal(page.items.some((item) => /DropWin/i.test(`${item.brand} ${item.catalogName ?? ""} ${item.name}`)), false);
    setBrowseHydrationDropReleaseNameForTests(null);
  });

  it("opens Shop All with plain everyday staples and strips leading punctuation", async () => {
    resetBrowseMemoryCache();
    const page = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24 });
    const names = page.items.map((item) => `${item.catalogName ?? ""} ${item.name}`.trim());
    const lead = names.slice(0, 12).join(" | ");
    assert.ok(names.slice(0, 12).some((name) => /2%\s+(?:reduced fat\s+)?milk/i.test(name)), lead);
    assert.ok(names.slice(0, 12).some((name) => /^bananas\b|\bbananas\b/i.test(name) && !/baby bananas/i.test(name)), lead);
    const plainBananaAt = names.findIndex((name) => /\bbananas\b/i.test(name) && !/baby/i.test(name));
    const babyBananaAt = names.findIndex((name) => /baby bananas/i.test(name));
    assert.ok(plainBananaAt >= 0, lead);
    if (babyBananaAt >= 0) assert.ok(plainBananaAt < babyBananaAt, lead);
    for (const bad of [/apple butter/i, /caramel apple|affy tapple/i, /bbq chicken|adaptable/i, /focaccia/i, /^\.\s*sargento/i, /kraft singles/i, /dr teal/i]) {
      assert.equal(names.slice(0, 12).some((name) => bad.test(name)), false, `${bad} in ${lead}`);
    }
    assert.equal(stripPromoTags(". Sargento Off the Block Extra Sharp Cheddar"), "Sargento Off the Block Extra Sharp Cheddar");
    assert.equal(isEverydayStapleProduct(product("apple-butter", "Applecreek Apple Butter", "dairy-eggs", "Applecreek")), false);
    assert.equal(isEverydayStapleProduct(product("caramel", "Affy Tapple Caramel Apples with Peanuts", "produce", "Affy Tapple")), false);
    assert.equal(isEverydayStapleProduct(product("bbq", "AdapTable Meals Kansas City Style BBQ Chicken Breast Filets", "meat-seafood", "AdapTable")), false);
    assert.equal(isEverydayStapleProduct(product("focaccia", "ACE Bakery Cheddar Onion Focaccia Bread Loaf", "bakery", "ACE Bakery")), false);
    assert.equal(isEverydayStapleProduct(product("singles", "Kraft Singles 2% Milk American Cheese Slices", "dairy-eggs", "Kraft")), false);
    assert.equal(isEverydayStapleProduct(product("teals", "Dr Teal's Milk Protein Epsom Salt Soak", "dairy-eggs", "Dr Teal's")), false);
    const ranked = sortProducts(
      [
        product("alta", "Alta Dena Milk", "dairy-eggs", "Alta Dena"),
        product("kroger", "Kroger 2% Reduced Fat Milk", "dairy-eggs", "Kroger"),
        product("baby", "Baby Bananas", "produce", "Fresh"),
        product("bananas", "Bananas", "produce", "Fresh"),
      ],
      "relevance"
    );
    assert.equal(ranked[0]?.id, "kroger");
    assert.ok(ranked.findIndex((item) => item.id === "bananas") < ranked.findIndex((item) => item.id === "baby"));
  });
});
