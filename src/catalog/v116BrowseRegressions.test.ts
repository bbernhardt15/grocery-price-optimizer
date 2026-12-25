import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { browseCatalog, resetBrowseMemoryCache } from "./service";
import { facetsFor, isEverydayStapleProduct, sortProducts } from "./browse";
import { browseDepartment, mapToDepartment } from "./departments";
import { stripPromoTags } from "./groceryScope";
import { groupOffersByUpc } from "./normalize";
import { CatalogMaster, CatalogOffer } from "../ingest/models";
import { addNamedItem } from "../../web/src/lib/list";
import { aisleForName } from "../../web/src/lib/aisle";
import type { BrowseProduct, CatalogOffer as Offer } from "./types";

function offer(price: number): Offer {
  return { storeName: "Kroger", price, onSale: false, availability: "in_stock", priceSource: "live" };
}

function product(id: string, name: string, departmentId: string, brand = "Brand"): BrowseProduct {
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
  };
}

describe("v116 live browse regressions", () => {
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
      ["milk-2", "2% Milk", "dairy-eggs", "Kroger"],
      ["milk-whole", "Whole Milk", "dairy-eggs", "Kroger"],
      ["bananas", "Bananas", "produce", "Fresh"],
      ["eggs", "Large Eggs", "dairy-eggs", "Kroger"],
      ["breast", "Chicken Breast", "meat-seafood", "Kroger"],
      ["bread", "Bread", "bakery", "Kroger"],
      ["butter", "Butter", "dairy-eggs", "Kroger"],
      ["cheese", "Cheddar Cheese", "dairy-eggs", "Kroger"],
      ["apples", "Gala Apples", "produce", "Fresh"],
    ] as const;
    for (const [key, name, departmentId, brand] of staples) {
      masters.push({ key, name, brand, departmentId, lastSeenAt: now, status: "active", outOfScope: false });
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
      });
    }

    const decoys = [
      ["dipping", "Baker's Dipping Chocolate", "snacks", "Baker's"],
      ["sunscreen", "Banana Boat Kids 360 Coverage Sunscreen Mist SPF 50+", "produce", "Banana Boat"],
      ["bare", "Bare Fruit Crunchy Banana", "snacks", "Bare"],
      ["rice", "Ben's Butter and Garlic Ready Rice", "pantry", "Ben's"],
      ["beyond", "Beyond Eggs", "dairy-eggs", "Purina"],
      ["jiffy", "Banana Muffin Mix", "bakery", '"JIFFY"'],
      ["doubleq", "Pink Salmon", "meat-seafood", 'Double "Q"'],
      ["sauce", "Campbell's Slow Cooker Sauces Apple Bourbon Pulled Pork", "meat-seafood", "Campbell's"],
      ["finger", "NUK Grins and Giggles Three-Sided Baby Fingerbrush", "produce", "NUK"],
    ] as const;
    for (const [key, name, departmentId, brand] of decoys) {
      masters.push({ key, name, brand, departmentId, lastSeenAt: now, status: "active", outOfScope: false });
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
      ["meat-seafood", "Pork Chop Pack", 80],
      ["pantry", "Canned Black Beans", 80],
      ["frozen", "Frozen Pizza", 80],
      ["produce", "Honeycrisp Bag", 80],
      ["dairy-eggs", "Vanilla Yogurt", 40],
      ["bakery", "Dinner Roll Pack", 40],
      ["deli", "Deli Pasta Salad", 40],
    ] as const;
    for (const [departmentId, label, count] of aisles) {
      for (let index = 0; index < count; index += 1) {
        const key = `${departmentId}-${String(index).padStart(3, "0")}`;
        masters.push({
          key,
          name: `${label} ${index}`,
          brand: `Brand${index}`,
          departmentId,
          lastSeenAt: now,
          status: "active",
          outOfScope: false,
        });
        const local = index === 0;
        offers.push({
          productKey: key,
          storeName: "Kroger",
          price: 4.49,
          zip: local ? "45102" : "45103",
          locationId: local ? "01400999" : "01400468",
          lastSeenAt: now,
          status: "active",
          priceSource: "live",
          outOfScope: false,
        });
        for (let loc = 0; loc < 10; loc += 1) {
          offers.push({
            productKey: key,
            storeName: "Kroger",
            price: 4.59 + loc / 100,
            zip: `1000${loc}`,
            locationId: ` distant-${loc}`.trim(),
            lastSeenAt: now,
            status: "active",
            priceSource: "live",
            outOfScope: false,
          });
        }
      }
    }

    await CatalogMaster.insertMany(masters);
    await CatalogOffer.insertMany(offers);
  });

  after(async () => {
    resetBrowseMemoryCache();
    if (previousDbFirst === undefined) delete process.env.CATALOG_DB_FIRST;
    else process.env.CATALOG_DB_FIRST = previousDbFirst;
    if (previousSeedZips === undefined) delete process.env.CATALOG_SEED_ZIPS;
    else process.env.CATALOG_SEED_ZIPS = previousSeedZips;
    await mongoose.disconnect();
    await memory.stop();
  });

  it("never lets one exact-ZIP Kroger offer drop the other 23 products on the page", async () => {
    resetBrowseMemoryCache();
    const page = await browseCatalog({
      zipCode: "45102",
      departmentId: "meat-seafood",
      sort: "relevance",
      limit: 24,
    });
    assert.equal(page.catalogSource, "database");
    assert.equal(page.items.length, 24, `meat page filled ${page.items.length}`);
    assert.ok(page.total >= 24);
    assert.equal(
      page.items.every((item) => item.offers.some((row) => row.priceSource !== "seed")),
      true
    );
  });

  it("fills all, meat-seafood, pantry, frozen, and produce pages up to the limit", async () => {
    resetBrowseMemoryCache();
    for (const departmentId of ["all", "meat-seafood", "pantry", "frozen", "produce"] as const) {
      const first = await browseCatalog({ zipCode: "45102", departmentId, sort: "relevance", limit: 24 });
      assert.equal(first.catalogSource, "database", departmentId);
      assert.ok(first.total >= 24, `${departmentId} total ${first.total}`);
      assert.equal(first.items.length, 24, `${departmentId} p1 filled ${first.items.length} of ${first.total}`);
      assert.equal(first.items.length === 0 && first.nextCursor != null, false);

      const page12 = await browseCatalog({
        zipCode: "45102",
        departmentId: "all",
        sort: "relevance",
        limit: 12,
        cursor: "48",
      });
      const page24 = await browseCatalog({
        zipCode: "45102",
        departmentId: "all",
        sort: "relevance",
        limit: 24,
        cursor: "48",
      });
      assert.ok(page12.items.length > 0, "all cursor=48 limit=12 returned no items");
      assert.ok(page24.items.length > 0, "all cursor=48 limit=24 returned no items");
      assert.equal(page24.items.length, 24, `all cursor=48 limit=24 filled ${page24.items.length}`);
    }
  });

  it("opens Shop All with everyday staples instead of alphabetical false friends", async () => {
    resetBrowseMemoryCache();
    const page = await browseCatalog({ zipCode: "45102", departmentId: "all", sort: "relevance", limit: 24 });
    const top = page.items.slice(0, 10).map((item) => item.name);
    const stapleNeedles = [/2%\s+milk|\bmilk\b/i, /banana/i, /eggs/i, /chicken breast/i, /bread/i, /butter/i, /cheese/i, /apple/i];
    const lead = page.items.slice(0, 12);
    for (const needle of stapleNeedles) {
      assert.ok(
        lead.some((item) => needle.test(`${item.name} ${item.catalogName ?? ""}`)),
        `missing staple ${needle} in ${top.join(" | ")}`
      );
    }
    assert.equal(
      page.items.slice(0, 10).some((item) => /banana boat|sunscreen|dipping chocolate|beyond eggs|ready rice|purina/i.test(`${item.name} ${item.brand}`)),
      false,
      top.join(" | ")
    );
    assert.equal(isEverydayStapleProduct(product("boat", "Banana Boat Kids Sunscreen Mist SPF 50+", "personal-care", "Banana Boat")), false);
    assert.equal(isEverydayStapleProduct(product("beyond", "Beyond Eggs", "pet", "Purina")), false);
    const ranked = sortProducts(
      [
        product("dip", "Baker's Dipping Chocolate", "snacks"),
        product("milk", "Whole Milk", "dairy-eggs"),
        product("bananas", "Bananas", "produce"),
      ],
      "relevance"
    );
    assert.equal(ranked[0]?.id, "milk");
  });

  it("strips stray brand quotes and keeps inch marks", () => {
    assert.equal(stripPromoTags('"JIFFY"'), "JIFFY");
    assert.equal(stripPromoTags('Double "Q"'), "Double Q");
    assert.equal(stripPromoTags('6" Sub Roll'), '6" Sub Roll');
    const grouped = groupOffersByUpc([
      {
        name: "Banana Muffin Mix",
        brand: '"JIFFY"',
        storeName: "Kroger",
        price: 1.48,
        priceSource: "live",
      },
    ]);
    assert.equal(grouped[0]?.brand, "JIFFY");
    const facets = facetsFor([
      product("jiffy", "Banana Muffin Mix", "bakery", '"JIFFY"'),
      product("q", "Pink Salmon", "meat-seafood", 'Double "Q"'),
    ]);
    assert.deepEqual(facets.brands, ["Double Q", "JIFFY"]);
  });

  it("refiles slow-cooker sauce, baby fingerbrushes, sunscreen, and Purina Beyond Eggs", () => {
    assert.equal(
      mapToDepartment(["Meat & Seafood"], "Campbell's Slow Cooker Sauces Apple Bourbon Pulled Pork").departmentId,
      "pantry"
    );
    assert.equal(
      browseDepartment(undefined, "NUK Grins and Giggles Three-Sided Baby Fingerbrush", "produce"),
      "personal-care"
    );
    assert.equal(
      browseDepartment(["Produce"], "Banana Boat Kids 360 Coverage Sunscreen Mist SPF 50+", "produce"),
      "personal-care"
    );
    assert.equal(browseDepartment(undefined, "Beyond Eggs", "dairy-eggs"), "pet");
    assert.equal(mapToDepartment(["Pet"], "Purina Grain Free Ocean Whitefish Cat Treats").departmentId, "pet");
  });

  it("keeps cleaned brands on live browse cards and facets", async () => {
    resetBrowseMemoryCache();
    const bakery = await browseCatalog({ zipCode: "45102", departmentId: "bakery", query: "muffin", sort: "relevance", limit: 24 });
    const muffin = bakery.items.find((item) => /muffin/i.test(item.name));
    if (muffin) assert.equal(muffin.brand.includes('"'), false);
    const meat = await browseCatalog({ zipCode: "45102", departmentId: "meat-seafood", query: "salmon", sort: "relevance", limit: 24 });
    const salmon = meat.items.find((item) => /salmon/i.test(item.name));
    if (salmon) assert.equal(salmon.brand, "Double Q");
    assert.equal(meat.facets.brands.some((brand) => brand.includes('"')), false);
  });

  it("merges quick-add Bananas into a catalog banana bunch", () => {
    const bunch = addNamedItem([], "Fresh Bunch of Organic Bananas – 5-7 Bananas", {
      departmentName: "Produce",
    });
    const merged = addNamedItem(bunch, "Bananas", aisleForName("Bananas"));
    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.quantity, 2);
    assert.equal(merged[0]?.departmentName, "Produce");
  });
});
