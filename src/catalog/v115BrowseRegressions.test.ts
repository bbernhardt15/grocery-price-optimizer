import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { browseCatalog, resetBrowseMemoryCache } from "./service";
import { sortProducts } from "./browse";
import { browseDepartment, mapToDepartment } from "./departments";
import { stripPromoTags } from "./groceryScope";
import { CatalogMaster, CatalogOffer } from "../ingest/models";
import { setBrowseReadDelayForTests } from "../ingest/readStore";
import type { BrowseProduct, CatalogOffer as Offer } from "./types";

function offer(price: number): Offer {
  return { storeName: "Kroger", price, onSale: false, availability: "in_stock", priceSource: "live" };
}

function product(id: string, name: string, departmentId: string, price: number): BrowseProduct {
  return {
    id,
    name,
    brand: "Brand",
    imageUrls: [],
    departmentId,
    departmentName: departmentId,
    storeBrand: false,
    offers: [offer(price)],
    bestOffer: offer(price),
  };
}

describe("v116 live browse regressions", () => {
  let memory: MongoMemoryServer;
  const previousDbFirst = process.env.CATALOG_DB_FIRST;

  before(async () => {
    process.env.CATALOG_DB_FIRST = "true";
    memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
    await CatalogMaster.createIndexes();
    await CatalogOffer.createIndexes();
    const now = new Date("2026-12-25T12:00:00.000Z");
    const masters = [];
    const offers = [];
    const staples = [
      ["milk", "Whole Milk", "dairy-eggs"],
      ["bananas", "Fresh Bananas", "produce"],
      ["eggs", "Large Eggs", "dairy-eggs"],
      ["breast", "Boneless Chicken Breast", "meat-seafood"],
      ["bread", "Sandwich Bread", "bakery"],
      ["cheese", "Cheddar Cheese", "dairy-eggs"],
      ["butter", "Salted Butter", "dairy-eggs"],
      ["apples", "Gala Apples", "produce"],
    ] as const;
    for (const [key, name, departmentId] of staples) {
      masters.push({ key, name, brand: "Kroger", departmentId, lastSeenAt: now, status: "active" as const, outOfScope: false });
      offers.push({
        productKey: key,
        storeName: "Kroger",
        price: 2.49,
        zip: "45103",
        locationId: "01400468",
        lastSeenAt: now,
        status: "active" as const,
        priceSource: "live" as const,
        outOfScope: false,
      });
    }
    for (let index = 0; index < 180; index += 1) {
      const key = `meat-${String(index).padStart(3, "0")}`;
      masters.push({
        key,
        name: `Meat Shelf Item ${index} Pork Chop Pack`,
        brand: `Brand${index}`,
        departmentId: "meat-seafood",
        lastSeenAt: now,
        status: "active" as const,
        outOfScope: false,
      });
      offers.push({
        productKey: key,
        storeName: "Walmart",
        price: 4.99,
        zip: "45103",
        lastSeenAt: now,
        status: "active" as const,
        priceSource: "live" as const,
        outOfScope: false,
      });
    }
    for (let index = 0; index < 120; index += 1) {
      const key = `pantry-${String(index).padStart(3, "0")}`;
      masters.push({
        key,
        name: `Canned Black Beans ${index} Pantry Can`,
        brand: `Pantry${index}`,
        departmentId: "pantry",
        lastSeenAt: now,
        status: "active" as const,
        outOfScope: false,
      });
      offers.push({
        productKey: key,
        storeName: "Walmart",
        price: 1.99,
        zip: "45103",
        lastSeenAt: now,
        status: "active" as const,
        priceSource: "live" as const,
        outOfScope: false,
      });
    }
    await CatalogMaster.insertMany(masters);
    await CatalogOffer.insertMany(offers);
  });

  after(async () => {
    setBrowseReadDelayForTests(0);
    resetBrowseMemoryCache();
    if (previousDbFirst === undefined) delete process.env.CATALOG_DB_FIRST;
    else process.env.CATALOG_DB_FIRST = previousDbFirst;
    await mongoose.disconnect();
    await memory.stop();
  });

  it("strips brand-edge quotes without breaking inch marks", () => {
    assert.equal(stripPromoTags('JIFFY" Banana Muffin Mix'), "JIFFY Banana Muffin Mix");
    assert.equal(stripPromoTags('"JIFFY" Banana Muffin Mix'), "JIFFY Banana Muffin Mix");
    assert.equal(stripPromoTags('6" Sub Roll'), '6" Sub Roll');
  });

  it("keeps everyday staples ahead of poultry hardware, pet food, muffin mix, and $249 bulk", () => {
    const ranked = sortProducts(
      [
        product("jiffy", 'JIFFY" Banana Muffin Mix', "bakery", 1.48),
        product("waterer", "Chicken Waterer Poultry Nipples", "other", 12.99),
        product("cat", "9Lives Cat Food With Real Chicken", "pet", 1.12),
        product("bulk", "Banquet Crispy Fried Chicken", "frozen", 249.57),
        product("salmon", "Chicken of The Sea Pink Salmon Pouch", "meat-seafood", 2.98),
        product("milk", "Whole Milk", "dairy-eggs", 3.28),
        product("bananas", "Fresh Bananas", "produce", 0.54),
      ],
      "relevance"
    );
    assert.deepEqual(
      ranked.slice(0, 2).map((row) => row.id),
      ["milk", "bananas"]
    );
    assert.equal(ranked.at(-1)?.id, "bulk");
  });

  it("reclassifies the remaining live misfiles at read time", () => {
    assert.equal(mapToDepartment(["Meat & Seafood"], "Audubon Park Chicken Scratch Feed").departmentId, "pet");
    assert.equal(
      browseDepartment(undefined, "1000 RITE FARM PRODUCTS CHICKEN WATERER SCREW IN POULTRY NIPPLES", "meat-seafood"),
      "other"
    );
    assert.equal(
      browseDepartment(undefined, "17inch Width Heavy Duty 2-in-1 Chicken Poop Scooper & Rake", "meat-seafood"),
      "other"
    );
    assert.equal(mapToDepartment(["Meat & Seafood"], "Durvet Party Mix Chicken Treat Mealworm-Corn").departmentId, "pet");
    assert.equal(mapToDepartment(["Meat & Seafood"], "Harvest Delight Poultry Treat").departmentId, "pet");
    assert.equal(mapToDepartment(["Meat & Seafood"], "B.F.F. PLAY - Best Feline Friend Paté").departmentId, "pet");
    assert.equal(mapToDepartment(["Meat & Seafood"], "9Lives Cat Food With Real Chicken").departmentId, "pet");
    assert.equal(mapToDepartment(["Meat & Seafood"], "Minties Teeth Cleaner Dental Cat Treats Chicken Flavored").departmentId, "pet");
    assert.equal(browseDepartment(undefined, "Ketogenic Diet Cookbook Paperback", "meat-seafood"), "other");
    assert.equal(mapToDepartment(["Meat & Seafood"], "Alessi Mix Soup Shelf-Stable Sicilian Chicken").departmentId, "pantry");
    assert.equal(mapToDepartment(["Meat & Seafood"], "Boar’s Head Deluxe Low Sodium Oven Roasted Beef").departmentId, "deli");
    assert.equal(mapToDepartment(["Meat & Seafood"], "Boar’s Head Top Round Corned Beef").departmentId, "deli");
    assert.equal(mapToDepartment(["Meat & Seafood"], "Brooklyn Cured Presliced Bresaola").departmentId, "deli");
    assert.equal(mapToDepartment(["Meat & Seafood"], "Kroger Thin Sliced Strip Steaks").departmentId, "meat-seafood");
    assert.equal(
      mapToDepartment(["Deli"], "RENACLIPY Stainless Steel Tofu Scoop Spoon for Cooking Soft Tofu").departmentId,
      "other"
    );
    assert.equal(mapToDepartment(["Produce"], "Nasoya Tofu").departmentId, "deli");
  });

  it("never serves demo or seed prices for paged Mongo browse, including slow refresh", async () => {
    resetBrowseMemoryCache();
    const first = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24 });
    assert.equal(first.catalogSource, "database");
    assert.ok(first.total > 40, `expected live total, got ${first.total}`);
    assert.equal(first.items.some((item) => item.offers.some((row) => row.priceSource === "seed")), false);
    assert.ok(first.items.some((item) => /milk|banana|egg|bread|cheese|butter|apple/i.test(item.name)));

    const wide = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 48 });
    assert.equal(wide.catalogSource, "database");
    assert.equal(wide.total, first.total);

    for (const cursor of ["48", "72"]) {
      const page = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 12, cursor });
      assert.equal(page.catalogSource, "database", `limit=12 cursor=${cursor}`);
      assert.equal(page.total, first.total);
      assert.ok(page.items.length > 0, `limit=12 cursor=${cursor} returned no items`);
    }

    const all72 = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24, cursor: "72" });
    assert.equal(all72.catalogSource, "database");
    assert.equal(all72.total, first.total);
    assert.ok(all72.items.length > 0);

    const meat = await browseCatalog({ zipCode: "45102", departmentId: "meat-seafood", sort: "relevance", limit: 24 });
    assert.equal(meat.catalogSource, "database");
    assert.ok(meat.total > 80, `meat total ${meat.total}`);
    for (const cursor of ["72", "120"]) {
      const page = await browseCatalog({
        zipCode: "45102",
        departmentId: "meat-seafood",
        sort: "relevance",
        limit: 24,
        cursor,
      });
      assert.equal(page.catalogSource, "database", `meat cursor=${cursor}`);
      assert.equal(page.total, meat.total);
      assert.ok(page.items.length > 0, `meat cursor=${cursor} truncated`);
    }

    const seen = new Set<string>();
    let cursor: string | null = "0";
    let pages = 0;
    while (cursor != null && pages < 20) {
      const page = await browseCatalog({
        zipCode: "45102",
        departmentId: "all",
        sort: "relevance",
        limit: 24,
        ...(cursor !== "0" ? { cursor } : {}),
      });
      assert.equal(page.catalogSource, "database");
      assert.equal(page.total, first.total);
      for (const item of page.items) {
        assert.equal(seen.has(item.id), false, `duplicate ${item.id}`);
        seen.add(item.id);
      }
      cursor = page.nextCursor;
      pages += 1;
    }
    assert.equal(seen.size, first.total);

    setBrowseReadDelayForTests(40);
    resetBrowseMemoryCache();
    const slow = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24 });
    setBrowseReadDelayForTests(0);
    assert.equal(slow.catalogSource, "database");
    assert.equal(slow.items.some((item) => item.offers.some((row) => row.priceSource === "seed")), false);
  });

  it("keeps cold and paged Mongo browse fast without demo fallback", async () => {
    resetBrowseMemoryCache();
    const coldStarted = Date.now();
    const cold = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24 });
    const coldMs = Date.now() - coldStarted;
    assert.equal(cold.catalogSource, "database");
    assert.ok(coldMs < 2500, `cold browse took ${coldMs}ms`);

    const pageStarted = Date.now();
    const page2 = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24, cursor: "24" });
    const pageMs = Date.now() - pageStarted;
    assert.equal(page2.catalogSource, "database");
    assert.ok(pageMs < 200, `paged browse took ${pageMs}ms`);
  });
});
