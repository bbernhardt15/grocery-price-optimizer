import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app";
import { Product } from "../models/Product";
import { mockProducts } from "../seed";
import { fetchMatchingProducts } from "../fetchMatchingProducts";
import { krogerService } from "../krogerService";
import { NOT_IN_SERVICE_AREA_CODE, OUT_OF_AREA_MESSAGE } from "../serviceArea";
import { walmartPricingProvider } from "../pricing/walmartProvider";
import { targetPricingProvider } from "../pricing/targetProvider";
import { flippProviderForStore, type FlippDealsProvider } from "../pricing/flipp/flippProvider";
import { FLIPP_MERCHANT_MAPPINGS } from "../pricing/flipp/merchants";

describe("POST /api/optimize-list", () => {
  let memory: MongoMemoryServer;
  let server: http.Server;
  let origin: string;
  const previousEnv = {
    KROGER_CLIENT_ID: process.env.KROGER_CLIENT_ID,
    KROGER_CLIENT_SECRET: process.env.KROGER_CLIENT_SECRET,
    KROGER_REDIRECT_URI: process.env.KROGER_REDIRECT_URI,
    WALMART_CONSUMER_ID: process.env.WALMART_CONSUMER_ID,
    WALMART_PRIVATE_KEY: process.env.WALMART_PRIVATE_KEY,
    WALMART_PUBLISHER_ID: process.env.WALMART_PUBLISHER_ID,
    TARGET_PARTNER_BASE_URL: process.env.TARGET_PARTNER_BASE_URL,
    TARGET_PARTNER_API_KEY: process.env.TARGET_PARTNER_API_KEY,
    FLIPP_ENABLED: process.env.FLIPP_ENABLED,
    FLIPP_ACCESS_TOKEN: process.env.FLIPP_ACCESS_TOKEN,
    GG_SHOW_AD_STORES: process.env.GG_SHOW_AD_STORES,
  };

  function clearPricingEnv(): void {
    delete process.env.KROGER_CLIENT_ID;
    delete process.env.KROGER_CLIENT_SECRET;
    delete process.env.KROGER_REDIRECT_URI;
    delete process.env.WALMART_CONSUMER_ID;
    delete process.env.WALMART_PRIVATE_KEY;
    delete process.env.WALMART_PUBLISHER_ID;
    delete process.env.TARGET_PARTNER_BASE_URL;
    delete process.env.TARGET_PARTNER_API_KEY;
    delete process.env.FLIPP_ENABLED;
    delete process.env.FLIPP_ACCESS_TOKEN;
  }

  function setKrogerCreds(): void {
    process.env.KROGER_CLIENT_ID = "test-client";
    process.env.KROGER_CLIENT_SECRET = "test-secret";
  }

  before(async () => {
    clearPricingEnv();
    process.env.GG_SHOW_AD_STORES = "1";
    memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
    await Product.insertMany(
      mockProducts.map((product) => ({
        ...product,
        lastUpdated: new Date(),
        updatedAt: new Date(),
      }))
    );

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    origin = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await mongoose.disconnect();
    await memory.stop();
    clearPricingEnv();
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  async function optimize(body: unknown): Promise<{ status: number; json: unknown }> {
    const response = await fetch(`${origin}/api/optimize-list`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, json: await response.json() };
  }

  it("regex-matches each grocery string and returns lists grouped by cheapest store", async () => {
    const { status, json } = await optimize({
      zipCode: "45202",
      groceryList: ["Gallon of Milk", "Loaf of Bread", "Dozen Eggs"],
      stores: ["Walmart", "Target", "Kroger"],
    });

    assert.equal(status, 200);
    const body = json as {
      stores: Array<{ storeName: string; items: Array<{ query: string; price: number }>; subtotal: number }>;
      unavailable: string[];
      total: number;
    };

    const byStore = Object.fromEntries(
      body.stores.map((store) => [store.storeName, store])
    );

    assert.equal(byStore.Kroger.items[0].query, "Gallon of Milk");
    assert.equal(byStore.Kroger.items[0].price, 2.89);

    assert.equal(byStore.Walmart.items[0].query, "Loaf of Bread");
    assert.equal(byStore.Walmart.items[0].price, 1.28);

    assert.equal(byStore.Target.items[0].query, "Dozen Eggs");
    assert.equal(byStore.Target.items[0].price, 1.99);

    assert.deepEqual(body.unavailable, []);
    assert.equal(body.total, 6.16);
  });

  it("matches partial strings such as milk against Gallon of Milk", async () => {
    const { status, json } = await optimize({
      zipCode: "45202",
      groceryList: ["milk"],
      stores: ["Kroger"],
    });

    assert.equal(status, 200);
    const body = json as {
      stores: Array<{ storeName: string; items: Array<{ name: string; price: number }> }>;
    };
    assert.equal(body.stores[0].storeName, "Kroger");
    assert.equal(body.stores[0].items[0].name, "Gallon of Milk");
    assert.equal(body.stores[0].items[0].price, 2.89);
  });

  it("rejects a raw array body instead of pricing it", async () => {
    const { status, json } = await optimize(["Whole Milk"]);
    assert.equal(status, 400);
    const body = json as { error: string; code?: string };
    assert.match(body.error, /JSON object/i);
    assert.equal(body.code, undefined);
  });

  it("leaves Target unchecked when GG_SHOW_AD_STORES is off", async () => {
    const previous = process.env.GG_SHOW_AD_STORES;
    delete process.env.GG_SHOW_AD_STORES;
    try {
      const { status, json } = await optimize({
      zipCode: "45202",
        groceryList: ["Dozen Eggs"],
        stores: ["Target", "Kroger", "Walmart"],
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{ storeName: string }>;
        pricingByStore?: Array<{ storeName: string }>;
      };
      assert.equal(body.stores.some((store) => store.storeName === "Target"), false);
      const priced = (body.pricingByStore || []).map((row) => row.storeName);
      assert.equal(priced.includes("Target"), false);
      assert.ok(priced.includes("Kroger"));
      assert.ok(priced.includes("Walmart"));
    } finally {
      if (previous === undefined) delete process.env.GG_SHOW_AD_STORES;
      else process.env.GG_SHOW_AD_STORES = previous;
    }
  });

  it("returns regex matches sorted by price so cheaper milk is picked first", async () => {
    await Product.create({
      name: "Whole Milk",
      brand: "Expensive Farms",
      storeName: "Kroger",
      price: 4.99,
      unit: "gal",
      normalizedUnit: "gal",
      lastUpdated: new Date(),
    });

    const matches = await fetchMatchingProducts(["milk"], ["Kroger"]);
    assert.ok(matches.length >= 2);
    assert.deepEqual(
      matches.map((product) => product.price),
      [...matches.map((product) => product.price)].sort((a, b) => a - b)
    );
    assert.equal(matches[0].name, "Gallon of Milk");
    assert.equal(matches[0].price, 2.89);

    const { status, json } = await optimize({
      zipCode: "45202",
      groceryList: ["milk"],
      stores: ["Kroger"],
    });
    assert.equal(status, 200);
    const body = json as {
      stores: Array<{ items: Array<{ name: string; price: number }> }>;
    };
    assert.equal(body.stores[0].items[0].name, "Gallon of Milk");
    assert.equal(body.stores[0].items[0].price, 2.89);
  });

  it("multiplies matched prices by parsed quantities in the JSON response", async () => {
    const { status, json } = await optimize({
      zipCode: "45202",
      groceryList: ["2 milk", "Bread x2"],
      stores: ["Walmart", "Target", "Kroger"],
    });

    assert.equal(status, 200);
    const body = json as {
      stores: Array<{
        storeName: string;
        items: Array<{ name: string; quantity: number; price: number; itemTotal: number }>;
        subtotal: number;
      }>;
      total: number;
    };
    const byStore = Object.fromEntries(
      body.stores.map((store) => [store.storeName, store])
    );

    assert.equal(byStore.Kroger.items[0].name, "Gallon of Milk");
    assert.equal(byStore.Kroger.items[0].quantity, 2);
    assert.equal(byStore.Kroger.items[0].price, 2.89);
    assert.equal(byStore.Kroger.items[0].itemTotal, 5.78);

    assert.equal(byStore.Walmart.items[0].name, "Loaf of Bread");
    assert.equal(byStore.Walmart.items[0].quantity, 2);
    assert.equal(byStore.Walmart.items[0].itemTotal, 2.56);

    assert.equal(body.total, 8.34);
  });

  it("looks up the nearest Kroger from zipCode and only prices that store", async () => {
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => {
      assert.equal(zipCode, "45202");
      return { locationId: "01400441", source: "live", zip: "45202", lookupFailed: false };
    };

    try {
      await Product.create({
        name: "Gallon of Milk",
        brand: "Faraway Farms",
        storeName: "Kroger",
        locationId: "99999999",
        price: 0.01,
        unit: "gal",
        normalizedUnit: "gal",
        lastUpdated: new Date(),
      });

      const { status, json } = await optimize({
        groceryList: ["milk"],
        zipCode: "45202",
      });

      assert.equal(status, 200);
      const body = json as {
        stores: Array<{ storeName: string; items: Array<{ name: string; price: number }> }>;
        zipCode?: string;
        locationId?: string;
      };

      assert.equal(body.zipCode, "45202");
      assert.equal(body.locationId, "01400441");
      assert.equal(body.stores.length, 1);
      assert.equal(body.stores[0].storeName, "Kroger");
      assert.equal(body.stores[0].items[0].name, "Gallon of Milk");
      assert.equal(body.stores[0].items[0].price, 2.89);
    } finally {
      krogerService.resolveClosestStore = originalLookup;
      await Product.deleteMany({ brand: "Faraway Farms" });
    }
  });

  it("still splits the trip across Walmart and Target when a ZIP selects a Kroger store", async () => {
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });

    try {
      const { status, json } = await optimize({
        groceryList: ["Gallon of Milk", "Loaf of Bread", "Dozen Eggs"],
        zipCode: "45202",
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{ storeName: string; handoff: { action: { type: string } } }>;
        tripPlan: { summary: string };
        locationId?: string;
      };
      assert.equal(body.locationId, "01400441");
      const names = body.stores.map((store) => store.storeName).sort();
      assert.deepEqual(names, ["Kroger", "Target", "Walmart"]);
      assert.match(body.tripPlan.summary, /Kroger/);
      assert.match(body.tripPlan.summary, /Walmart/);
      assert.match(body.tripPlan.summary, /Target/);
    } finally {
      krogerService.resolveClosestStore = originalLookup;
    }
  });

  it("rejects an empty zipCode string", async () => {
    const { status, json } = await optimize({
      groceryList: ["milk"],
      zipCode: "  ",
    });
    assert.equal(status, 400);
    const body = json as { error: string };
    assert.match(body.error, /zipCode/i);
  });

  it("rejects a plan that omits zipCode", async () => {
    const missing = await optimize({ groceryList: ["Whole Milk"] });
    assert.equal(missing.status, 400);
    assert.match((missing.json as { error: string }).error, /5-digit ZIP/i);

    const malformed = await optimize({ groceryList: ["Whole Milk"], zipCode: "4520" });
    assert.equal(malformed.status, 400);
    assert.match((malformed.json as { error: string }).error, /5-digit ZIP/i);

    const letters = await optimize({ groceryList: ["Whole Milk"], zipCode: "abc" });
    assert.equal(letters.status, 400);

    const nothing = await optimize(null);
    assert.equal(nothing.status, 400);
  });

  it("refuses a ZIP outside the Kroger and Walmart service area", async () => {
    let lookups = 0;
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async () => {
      lookups += 1;
      return { locationId: "01400441", source: "live", zip: "04101", lookupFailed: false };
    };
    try {
      const { status, json } = await optimize({
        groceryList: ["milk"],
        zipCode: "04101",
      });
      assert.equal(status, 422);
      const body = json as { error: string; code: string };
      assert.equal(body.error, OUT_OF_AREA_MESSAGE);
      assert.equal(body.code, NOT_IN_SERVICE_AREA_CODE);
      assert.equal(lookups, 0);

      const vermont = await optimize({ groceryList: ["milk"], zipCode: "05401" });
      assert.equal(vermont.status, 422);
      assert.equal((vermont.json as { code: string }).code, NOT_IN_SERVICE_AREA_CODE);

      const poBox = await optimize({ groceryList: ["Gallon of Milk"], zipCode: "45201" });
      assert.equal(poBox.status, 200);
      assert.equal(lookups, 1);
    } finally {
      krogerService.resolveClosestStore = originalLookup;
    }
  });

  it("skips the live Products API when matching live rows are fresher than 24 hours", async () => {
    setKrogerCreds();
    let liveCalls = 0;
    const originalSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live",
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async () => {
      liveCalls += 1;
      return [];
    };

    try {
      await Product.create({
        name: "Cached Live Milk",
        brand: "Kroger",
        storeName: "Kroger",
        price: 2.51,
        unit: "gal",
        normalizedUnit: "gal",
        priceSource: "live",
        lastUpdated: new Date(),
        updatedAt: new Date(),
      });

      const { status, json } = await optimize({
      zipCode: "45202",
        groceryList: ["Cached Live Milk"],
        stores: ["Kroger"],
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{
          items: Array<{ name: string; price: number; priceSource?: string }>;
          pricing?: { source: string; label: string };
        }>;
      };
      assert.equal(body.stores[0].items[0].name, "Cached Live Milk");
      assert.equal(body.stores[0].items[0].price, 2.51);
      assert.equal(body.stores[0].items[0].priceSource, "cached_live");
      assert.equal(body.stores[0].pricing?.source, "cached_live");
      assert.equal(liveCalls, 0);
    } finally {
      krogerService.searchProducts = originalSearch;
      krogerService.resolveClosestStore = originalLookup;
      delete process.env.KROGER_CLIENT_ID;
      delete process.env.KROGER_CLIENT_SECRET;
      await Product.deleteMany({ name: "Cached Live Milk" });
    }
  });

  it("uses the seed catalog for Kroger when client-credentials are missing", async () => {
    let liveCalls = 0;
    const originalSearch = krogerService.searchProducts.bind(krogerService);
    krogerService.searchProducts = async () => {
      liveCalls += 1;
      return [];
    };

    try {
      const { status, json } = await optimize({
      zipCode: "45202",
        groceryList: ["milk"],
        stores: ["Kroger"],
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{
          items: Array<{ name: string; price: number; priceSource?: string }>;
          pricing?: { source: string; label: string };
        }>;
        pricingByStore: Array<{ storeName: string; source: string; label: string }>;
      };
      assert.equal(body.stores[0].items[0].name, "Gallon of Milk");
      assert.equal(body.stores[0].items[0].price, 2.89);
      assert.equal(body.stores[0].items[0].priceSource, "seed");
      assert.equal(body.stores[0].pricing?.label, "Demo catalog");
      assert.equal(liveCalls, 0);
    } finally {
      krogerService.searchProducts = originalSearch;
    }
  });

  it("on a cache miss, fetches live Kroger prices and upserts them before optimizing", async () => {
    setKrogerCreds();
    const originalSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async (term: string, locationId?: string) => {
      assert.equal(term, "quinoa");
      assert.equal(locationId, "01400441");
      return [
        {
          name: "Organic Quinoa",
          brand: "Simple Truth",
          storeName: "Kroger",
          locationId,
          price: 4.5,
          unit: "oz",
          normalizedUnit: "oz",
        },
      ];
    };

    try {
      const { status, json } = await optimize({
        groceryList: ["quinoa"],
        zipCode: "45202",
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{ storeName: string; items: Array<{ name: string; price: number }> }>;
        locationId?: string;
      };
      assert.equal(body.locationId, "01400441");
      assert.equal(body.stores[0].storeName, "Kroger");
      assert.equal(body.stores[0].items[0].name, "Organic Quinoa");
      assert.equal(body.stores[0].items[0].price, 4.5);

      const saved = await Product.findOne({ name: "Organic Quinoa" }).lean();
      assert.ok(saved);
      assert.equal(saved?.price, 4.5);
      assert.equal(saved?.priceSource, "live");
      assert.ok(saved?.updatedAt);
      assert.ok(Date.now() - new Date(saved.updatedAt).getTime() < 60_000);
    } finally {
      krogerService.searchProducts = originalSearch;
      krogerService.resolveClosestStore = originalLookup;
      delete process.env.KROGER_CLIENT_ID;
      delete process.env.KROGER_CLIENT_SECRET;
    }
  });

  it("treats rows older than 24 hours as a cache miss and refreshes them", async () => {
    setKrogerCreds();
    const originalSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async () => [
      {
        name: "Smoked Paprika",
        brand: "Kroger",
        storeName: "Kroger",
        locationId: "01400441",
        price: 1.25,
        unit: "oz",
        normalizedUnit: "oz",
      },
    ];

    try {
      const created = await Product.create({
        name: "Smoked Paprika",
        brand: "Kroger",
        storeName: "Kroger",
        locationId: "01400441",
        price: 9.99,
        unit: "oz",
        normalizedUnit: "oz",
        lastUpdated: new Date(Date.now() - 25 * 60 * 60 * 1000),
        priceSource: "live",
      });
      await Product.updateOne(
        { _id: created._id },
        { $set: { updatedAt: new Date(Date.now() - 25 * 60 * 60 * 1000) } },
        { timestamps: false }
      );

      const { status, json } = await optimize({
        groceryList: ["paprika"],
        zipCode: "45202",
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{ items: Array<{ name: string; price: number }> }>;
      };
      assert.equal(body.stores[0].items[0].name, "Smoked Paprika");
      assert.equal(body.stores[0].items[0].price, 1.25);

      const saved = await Product.findOne({ name: "Smoked Paprika", brand: "Kroger" }).lean();
      assert.equal(saved?.price, 1.25);
      assert.equal(saved?.priceSource, "live");
      assert.ok(saved?.updatedAt);
      assert.ok(Date.now() - new Date(saved.updatedAt).getTime() < 60_000);
    } finally {
      krogerService.searchProducts = originalSearch;
      krogerService.resolveClosestStore = originalLookup;
      delete process.env.KROGER_CLIENT_ID;
      delete process.env.KROGER_CLIENT_SECRET;
    }
  });

  it("matches FatSecret names to local products by keywords, then the first two words", async () => {
    await Product.create({
      name: "Honey Nut Cheerios",
      brand: "General Mills",
      storeName: "Kroger",
      locationId: "01400441",
      price: 4.29,
      unit: "oz",
      normalizedUnit: "oz",
      lastUpdated: new Date(),
      updatedAt: new Date(),
    });

    const { status, json } = await optimize({
      zipCode: "45202",
      items: [
        {
          name: "Honey Nut Cheerios Cereal",
          brand: "General Mills",
          foodId: "cheerios-hn",
          quantity: 1,
        },
      ],
      stores: ["Kroger"],
    });

    assert.equal(status, 200);
    const body = json as {
      stores: Array<{ items: Array<{ name: string; query: string; price: number }> }>;
      unavailable: string[];
    };
    assert.deepEqual(body.unavailable, []);
    assert.equal(body.stores[0].items[0].query, "Honey Nut Cheerios Cereal");
    assert.equal(body.stores[0].items[0].name, "Honey Nut Cheerios");
    assert.equal(body.stores[0].items[0].price, 4.29);
    await Product.deleteMany({ name: "Honey Nut Cheerios" });
  });

  it("prices Cheerios, honey, and sandwich bread from live Kroger when they are not seeded", async () => {
    setKrogerCreds();
    await Product.deleteMany({
      name: /cheerios|honey|sandwich bread/i,
    });
    const originalSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async (term: string, locationId?: string) => {
      assert.equal(locationId, "01400441");
      const catalog: Record<string, Array<{ name: string; brand: string; price: number }>> = {
        Cheerios: [
          { name: "Cheerios Toasted Whole Grain Oat Cereal", brand: "General Mills", price: 4.29 },
        ],
        Honey: [{ name: "Sue Bee Clover Honey", brand: "Sue Bee", price: 5.49 }],
        "White Sandwich Bread": [
          { name: "Kroger White Sandwich Bread", brand: "Kroger", price: 1.59 },
        ],
      };
      return (catalog[term] ?? []).map((product) => ({
        ...product,
        storeName: "Kroger",
        locationId,
        unit: "oz" as const,
        normalizedUnit: "oz" as const,
      }));
    };

    try {
      const { status, json } = await optimize({
        items: [
          { name: "Cheerios", brand: "General Mills", quantity: 1 },
          { name: "Honey", brand: "Sue Bee", quantity: 1 },
          { name: "White Sandwich Bread (28g)", brand: "Great Value", quantity: 1 },
        ],
        zipCode: "45103",
      });

      assert.equal(status, 200);
      const body = json as {
        stores: Array<{
          storeName: string;
          items: Array<{ query: string; name: string; price: number }>;
          subtotal: number;
        }>;
        unavailable: string[];
        total: number;
      };
      assert.deepEqual(body.unavailable, []);
      assert.equal(body.stores.length, 1);
      assert.equal(body.stores[0].storeName, "Kroger");
      const byQuery = Object.fromEntries(
        body.stores[0].items.map((item) => [item.query, item])
      );
      assert.equal(byQuery.Cheerios.price, 4.29);
      assert.equal(byQuery.Cheerios.name, "Cheerios Toasted Whole Grain Oat Cereal");
      assert.equal(byQuery.Honey.price, 5.49);
      assert.equal(byQuery["White Sandwich Bread (28g)"].name, "Kroger White Sandwich Bread");
      assert.equal(byQuery["White Sandwich Bread (28g)"].price, 1.59);
      assert.equal(body.total, 11.37);
    } finally {
      krogerService.searchProducts = originalSearch;
      krogerService.resolveClosestStore = originalLookup;
      delete process.env.KROGER_CLIENT_ID;
      delete process.env.KROGER_CLIENT_SECRET;
      await Product.deleteMany({
        name: {
          $in: [
            "Cheerios Toasted Whole Grain Oat Cereal",
            "Sue Bee Clover Honey",
            "Kroger White Sandwich Bread",
          ],
        },
      });
    }
  });

  it("matches a FatSecret (28g) bread name to a local loaf without that serving token", async () => {
    await Product.create({
      name: "Great Value White Sandwich Bread",
      brand: "Great Value",
      storeName: "Kroger",
      locationId: "01400441",
      price: 1.29,
      unit: "oz",
      normalizedUnit: "oz",
      lastUpdated: new Date(),
      updatedAt: new Date(),
    });

    const { status, json } = await optimize({
      items: [
        {
          name: "White Sandwich Bread (28g)",
          brand: "Great Value",
          quantity: 1,
        },
      ],
      zipCode: "45103",
    });

    assert.equal(status, 200);
    const body = json as {
      stores: Array<{ items: Array<{ name: string; price: number }> }>;
      unavailable: string[];
    };
    assert.deepEqual(body.unavailable, []);
    assert.equal(body.stores[0].items[0].name, "Great Value White Sandwich Bread");
    assert.equal(body.stores[0].items[0].price, 1.29);
  });

  it("returns 503 when live Kroger pricing is down and the items are not in the catalog", async () => {
    setKrogerCreds();
    await Product.deleteMany({
      name: /cheerios|honey/i,
    });
    const originalSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async () => {
      throw new Error(
        "Kroger API credentials are missing. Set KROGER_CLIENT_ID and KROGER_CLIENT_SECRET on the server."
      );
    };

    try {
      const { status, json } = await optimize({
        items: [
          { name: "Cheerios", brand: "General Mills", quantity: 1 },
          { name: "Honey", brand: "Sue Bee", quantity: 1 },
        ],
        zipCode: "45103",
      });

      assert.equal(status, 503);
      const body = json as { error: string; unavailable: string[] };
      assert.match(body.error, /Live store prices are unavailable/);
      assert.match(body.error, /KROGER_CLIENT_ID/);
      assert.deepEqual(body.unavailable, ["Cheerios", "Honey"]);
    } finally {
      krogerService.searchProducts = originalSearch;
      krogerService.resolveClosestStore = originalLookup;
      delete process.env.KROGER_CLIENT_ID;
      delete process.env.KROGER_CLIENT_SECRET;
    }
  });

  it("accepts verified product objects with quantities on items", async () => {
    const { status, json } = await optimize({
      zipCode: "45202",
      items: [
        {
          name: "Gallon of Milk",
          brand: "Kroger",
          foodId: "50953",
          quantity: 2,
        },
      ],
      stores: ["Kroger"],
    });

    assert.equal(status, 200);
    const body = json as {
      stores: Array<{
        items: Array<{ name: string; quantity: number; itemTotal: number }>;
      }>;
    };
    assert.equal(body.stores[0].items[0].name, "Gallon of Milk");
    assert.equal(body.stores[0].items[0].quantity, 2);
    assert.equal(body.stores[0].items[0].itemTotal, 5.78);
  });

  it("includes a trip plan and per-store checkout handoff", async () => {
    const { status, json } = await optimize({
      zipCode: "45202",
      groceryList: ["Gallon of Milk", "Loaf of Bread", "Dozen Eggs"],
      stores: ["Walmart", "Target", "Kroger"],
    });

    assert.equal(status, 200);
    const body = json as {
      tripPlan: { summary: string; storeCount: number; itemCount: number };
      stores: Array<{
        storeName: string;
        itemCount: number;
        handoff: {
          storeName: string;
          itemCount: number;
          action: { type: string; label: string; url?: string; status: string };
          items: Array<{ name: string; url?: string }>;
        };
      }>;
    };

    assert.equal(body.tripPlan.storeCount, 3);
    assert.match(body.tripPlan.summary, /Kroger/);
    assert.match(body.tripPlan.summary, /Walmart/);
    assert.match(body.tripPlan.summary, /Target/);

    const byStore = Object.fromEntries(
      body.stores.map((store) => [store.storeName, store])
    );

    assert.equal(byStore.Kroger.handoff.action.type, "shop_list");
    assert.equal(byStore.Kroger.handoff.action.label, "Open Kroger list");
    assert.equal(byStore.Kroger.handoff.action.status, "ready");
    assert.match(byStore.Kroger.handoff.action.url ?? "", /kroger\.com\/search/);
    assert.match(byStore.Kroger.handoff.items[0].url ?? "", /kroger\.com\/search/);

    assert.equal(byStore.Walmart.handoff.action.type, "shop_list");
    assert.equal(byStore.Walmart.handoff.action.label, "Open Walmart list");
    assert.match(byStore.Walmart.handoff.action.url ?? "", /walmart\.com\/search/);

    assert.equal(byStore.Target.handoff.action.type, "shop_list");
    assert.equal(byStore.Target.handoff.action.label, "Open Target list");
    assert.match(byStore.Target.handoff.action.url ?? "", /target\.com\/s/);

    const bodyWithPricing = json as {
      pricingByStore: Array<{ storeName: string; source: string; label: string }>;
      stores: Array<{ storeName: string; pricing?: { label: string; source: string } }>;
    };
    for (const store of bodyWithPricing.stores) {
      assert.equal(store.pricing?.source, "seed");
      assert.equal(store.pricing?.label, "Demo catalog");
    }
    const reportNames = bodyWithPricing.pricingByStore.map((row) => row.storeName).sort();
    assert.deepEqual(reportNames, ["Kroger", "Target", "Walmart"]);
  });

  it("offers Add to Kroger cart when shopper OAuth redirect URI is configured", async () => {
    await Product.updateOne(
      { name: "Gallon of Milk", storeName: "Kroger" },
      { $set: { upc: "0001111041700", productId: "0001111041700" } }
    );
    process.env.KROGER_CLIENT_ID = "id";
    process.env.KROGER_CLIENT_SECRET = "secret";
    process.env.KROGER_REDIRECT_URI =
      "https://grocery-gitter.up.railway.app/api/kroger/oauth/callback";
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live",
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    let status = 0;
    let json: unknown = null;
    try {
      const result = await optimize({
        zipCode: "45202",
        groceryList: ["Gallon of Milk"],
        stores: ["Kroger"],
      });
      status = result.status;
      json = result.json;
    } finally {
      krogerService.resolveClosestStore = originalLookup;
    }
    await Product.updateOne(
      { name: "Gallon of Milk", storeName: "Kroger" },
      { $unset: { upc: 1, productId: 1 } }
    );
    delete process.env.KROGER_REDIRECT_URI;
    delete process.env.KROGER_CLIENT_ID;
    delete process.env.KROGER_CLIENT_SECRET;

    assert.equal(status, 200);
    const body = json as {
      stores: Array<{
        storeName: string;
        handoff: {
          action: {
            type: string;
            label: string;
            status: string;
            url?: string;
            fallbackUrl?: string;
          };
          items: Array<{ upc?: string }>;
        };
      }>;
    };
    const kroger = body.stores.find((store) => store.storeName === "Kroger");
    assert.ok(kroger);
    assert.equal(kroger.handoff.items[0].upc, "0001111041700");
    assert.equal(kroger.handoff.action.type, "kroger_cart");
    assert.equal(kroger.handoff.action.label, "Send to Kroger cart");
    assert.equal(kroger.handoff.action.status, "needs_shopper_login");
    assert.equal(kroger.handoff.action.url, "/api/kroger/cart/start");
    assert.match(kroger.handoff.action.fallbackUrl ?? "", /kroger\.com\/search/);
  });

  it("splits a ZIP trip across live Kroger, Walmart, and Target when all three providers return prices", async () => {
    setKrogerCreds();
    process.env.WALMART_CONSUMER_ID = "walmart-consumer";
    process.env.WALMART_PRIVATE_KEY =
      "-----BEGIN PRIVATE KEY-----\nMIIB\n-----END PRIVATE KEY-----";
    process.env.WALMART_PUBLISHER_ID = "impact-1";
    process.env.TARGET_PARTNER_BASE_URL = "https://partner.example.test";
    process.env.TARGET_PARTNER_API_KEY = "partner-key";

    const originalKrogerSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    const originalWalmart = walmartPricingProvider.searchProducts.bind(
      walmartPricingProvider
    );
    const originalNearest = walmartPricingProvider.getNearestStore.bind(
      walmartPricingProvider
    );
    const originalTarget = targetPricingProvider.searchProducts.bind(
      targetPricingProvider
    );

    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async (term: string) => {
      const catalog: Record<string, { name: string; price: number }> = {
        "Oat Milk": { name: "Simple Truth Oat Milk", price: 2.1 },
        "Sourdough Loaf": { name: "Kroger Sourdough Loaf", price: 3.8 },
        "Pasture Eggs": { name: "Kroger Pasture Eggs", price: 4.2 },
      };
      const hit = catalog[term];
      return hit
        ? [
            {
              name: hit.name,
              brand: "Kroger",
              storeName: "Kroger",
              locationId: "01400441",
              price: hit.price,
              unit: "count",
              normalizedUnit: "count",
              productId: "k-" + term.replace(/\s+/g, "").toLowerCase(),
            },
          ]
        : [];
    };
    walmartPricingProvider.getNearestStore = async () => ({
      storeId: "2066",
      name: "WM Supercenter",
      streetAddress: "2727 DUNVALE RD",
      city: "HOUSTON",
      state: "TX",
      zip: "77063",
    });
    walmartPricingProvider.searchProducts = async (term: string) => {
      const catalog: Record<string, { name: string; price: number; id: string }> = {
        "Oat Milk": { name: "Great Value Oat Milk", price: 3.2, id: "1001" },
        "Sourdough Loaf": { name: "Marketside Sourdough Loaf", price: 1.15, id: "554433" },
        "Pasture Eggs": { name: "Great Value Pasture Eggs", price: 3.4, id: "1002" },
      };
      const hit = catalog[term];
      return hit
        ? [
            {
              name: hit.name,
              brand: "Great Value",
              storeName: "Walmart",
              price: hit.price,
              unit: "count",
              normalizedUnit: "count",
              productId: hit.id,
              priceSource: "live",
            },
          ]
        : [];
    };
    targetPricingProvider.searchProducts = async (term: string) => {
      const catalog: Record<string, { name: string; price: number; id: string }> = {
        "Oat Milk": { name: "Good & Gather Oat Milk", price: 3.5, id: "t-oat" },
        "Sourdough Loaf": { name: "Good & Gather Sourdough Loaf", price: 2.4, id: "t-bread" },
        "Pasture Eggs": { name: "Good & Gather Pasture Eggs", price: 1.45, id: "t-eggs" },
      };
      const hit = catalog[term];
      return hit
        ? [
            {
              name: hit.name,
              brand: "Good & Gather",
              storeName: "Target",
              price: hit.price,
              unit: "count",
              normalizedUnit: "count",
              productId: hit.id,
              priceSource: "live",
            },
          ]
        : [];
    };

    try {
      const { status, json } = await optimize({
        groceryList: ["Oat Milk", "Sourdough Loaf", "Pasture Eggs"],
        zipCode: "45202",
      });
      assert.equal(status, 200);
      const body = json as {
        tripPlan: { summary: string };
        stores: Array<{
          storeName: string;
          items: Array<{ query: string; price: number; priceSource?: string }>;
          pricing?: { source: string; label: string };
          nearbyStore?: { name: string; storeId: string };
          handoff: { action: { type?: string; label?: string; url?: string } };
        }>;
        pricingByStore: Array<{ storeName: string; source: string; label: string }>;
        pricingWarning?: string;
      };

      assert.equal(body.pricingWarning, undefined);
      assert.match(body.tripPlan.summary, /Kroger/);
      assert.match(body.tripPlan.summary, /Walmart/);
      assert.match(body.tripPlan.summary, /Target/);

      const byStore = Object.fromEntries(
        body.stores.map((store) => [store.storeName, store])
      );
      assert.equal(byStore.Kroger.items[0].query, "Oat Milk");
      assert.equal(byStore.Kroger.items[0].price, 2.1);
      assert.equal(byStore.Kroger.items[0].priceSource, "live");
      assert.equal(byStore.Kroger.pricing?.label, "Live prices");

      assert.equal(byStore.Walmart.items[0].query, "Sourdough Loaf");
      assert.equal(byStore.Walmart.items[0].price, 1.15);
      assert.equal(byStore.Walmart.pricing?.source, "live");
      assert.equal(byStore.Walmart.nearbyStore?.name, "WM Supercenter");
      assert.equal(byStore.Walmart.nearbyStore?.storeId, "2066");
      assert.equal(byStore.Walmart.handoff.action.type, "walmart_cart");
      assert.equal(byStore.Walmart.handoff.action.label, "Open in Walmart cart");
      const walmartCart = new URL(byStore.Walmart.handoff.action.url ?? "");
      assert.match(walmartCart.pathname, /\/c\/impact-1\/568844\/9383$/);
      const walmartDestination = new URL(walmartCart.searchParams.get("u") ?? "");
      assert.equal(
        walmartDestination.origin + walmartDestination.pathname,
        "https://www.walmart.com/sc/cart/addToCart"
      );
      assert.equal(walmartDestination.searchParams.get("items"), "554433");
      assert.equal(walmartDestination.searchParams.get("storeId"), "2066");
      assert.equal(walmartDestination.searchParams.get("ap"), null);

      assert.equal(byStore.Target.items[0].query, "Pasture Eggs");
      assert.equal(byStore.Target.items[0].price, 1.45);
      assert.equal(byStore.Target.pricing?.source, "live");
      assert.match(byStore.Target.handoff.action.url ?? "", /target\.com\/p\/-\/A-t-eggs/);

      const liveReports = Object.fromEntries(
        body.pricingByStore.map((row) => [row.storeName, row])
      );
      assert.equal(liveReports.Kroger.source, "live");
      assert.equal(liveReports.Walmart.source, "live");
      assert.equal(liveReports.Target.source, "live");
    } finally {
      krogerService.searchProducts = originalKrogerSearch;
      krogerService.resolveClosestStore = originalLookup;
      walmartPricingProvider.searchProducts = originalWalmart;
      walmartPricingProvider.getNearestStore = originalNearest;
      targetPricingProvider.searchProducts = originalTarget;
      clearPricingEnv();
    }
  });

  it("keeps a Kroger/Walmart seed split when Target live fails and labels the failure", async () => {
    setKrogerCreds();
    process.env.TARGET_PARTNER_BASE_URL = "https://partner.example.test";
    process.env.TARGET_PARTNER_API_KEY = "partner-key";

    const originalKrogerSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    const originalTarget = targetPricingProvider.searchProducts.bind(
      targetPricingProvider
    );
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async () => [];
    targetPricingProvider.searchProducts = async () => {
      throw new Error("Target partner feed failed (503)");
    };
    // "Gallon of Milk" / "Dozen Eggs" match on milk and eggs. Drop live rows
    // from earlier cases so this request actually falls back to the seed catalog.
    await Product.deleteMany({
      name: {
        $in: [
          "Simple Truth Oat Milk",
          "Great Value Oat Milk",
          "Good & Gather Oat Milk",
          "Kroger Pasture Eggs",
          "Great Value Pasture Eggs",
          "Good & Gather Pasture Eggs",
        ],
      },
    });

    try {
      const { status, json } = await optimize({
        groceryList: ["Gallon of Milk", "Loaf of Bread", "Dozen Eggs"],
        zipCode: "45202",
        stores: ["Kroger", "Walmart", "Target"],
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{ storeName: string }>;
        pricingWarning?: string;
        pricingByStore: Array<{
          storeName: string;
          source: string;
          error?: string;
          usedFallback: boolean;
        }>;
      };
      const names = body.stores.map((store) => store.storeName).sort();
      assert.deepEqual(names, ["Kroger", "Target", "Walmart"]);
      assert.match(body.pricingWarning ?? "", /Target partner feed failed/);
      const targetReport = body.pricingByStore.find(
        (row) => row.storeName === "Target"
      );
      assert.equal(targetReport?.source, "seed");
      assert.equal(targetReport?.usedFallback, true);
      assert.match(targetReport?.error ?? "", /503/);
    } finally {
      krogerService.searchProducts = originalKrogerSearch;
      krogerService.resolveClosestStore = originalLookup;
      targetPricingProvider.searchProducts = originalTarget;
      clearPricingEnv();
    }
  });

  it("lets Flipp weekly-ad prices for Aldi and Target compete with live Kroger when FLIPP_ENABLED", async () => {
    process.env.FLIPP_ENABLED = "true";
    setKrogerCreds();

    const originalKrogerSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    const stubs: Array<{
      store: string;
      original: FlippDealsProvider["searchProducts"];
    }> = [];

    function stubFlipp(
      storeName: string,
      search: FlippDealsProvider["searchProducts"]
    ): void {
      const provider = flippProviderForStore(storeName);
      assert.ok(provider, `expected Flipp mapping for ${storeName}`);
      stubs.push({
        store: storeName,
        original: provider.searchProducts.bind(provider),
      });
      provider.searchProducts = search;
    }

    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async (term: string) => {
      if (term !== "FlippAmaranth") {
        return [];
      }
      return [
        {
          name: "Simple Truth FlippAmaranth",
          brand: "Kroger",
          storeName: "Kroger",
          locationId: "01400441",
          price: 3.1,
          unit: "count",
          normalizedUnit: "count",
          productId: "k-amaranth",
        },
      ];
    };

    for (const mapping of FLIPP_MERCHANT_MAPPINGS) {
      stubFlipp(mapping.storeName, async (term, context) => {
        if (mapping.storeName === "Aldi") {
          assert.equal(context?.zipCode, "45202");
          if (term !== "FlippAmaranth") {
            return [];
          }
          return [
            {
              name: "Friendly Farms FlippAmaranth",
              brand: "Friendly Farms",
              storeName: "Aldi",
              locationId: "45202",
              price: 1.79,
              unit: "count",
              normalizedUnit: "count",
              priceSource: "weekly_ad",
            },
          ];
        }
        if (mapping.storeName === "Target") {
          assert.equal(context?.zipCode, "45202");
          if (term !== "FlippBokChoy") {
            return [];
          }
          return [
            {
              name: "Good & Gather FlippBokChoy",
              brand: "Good & Gather",
              storeName: "Target",
              locationId: "45202",
              price: 1.45,
              unit: "count",
              normalizedUnit: "count",
              priceSource: "weekly_ad",
            },
          ];
        }
        return [];
      });
    }
    try {
      const { status, json } = await optimize({
        groceryList: ["FlippAmaranth", "FlippBokChoy"],
        zipCode: "45202",
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{
          storeName: string;
          items: Array<{ query: string; price: number; priceSource?: string }>;
          pricing?: { source: string; label: string; detail: string };
        }>;
        pricingByStore: Array<{
          storeName: string;
          source: string;
          label: string;
        }>;
        pricingWarning?: string;
      };

      const byStore = Object.fromEntries(
        body.stores.map((store) => [store.storeName, store])
      );
      assert.equal(byStore.Aldi.items[0].query, "FlippAmaranth");
      assert.equal(byStore.Aldi.items[0].price, 1.79);
      assert.equal(byStore.Aldi.items[0].priceSource, "weekly_ad");
      assert.equal(byStore.Aldi.pricing?.label, "Weekly ad, not shelf price");
      assert.match(byStore.Aldi.pricing?.detail ?? "", /not a shelf price/i);
      assert.match(byStore.Aldi.pricing?.detail ?? "", /not a full live shelf/i);

      assert.equal(byStore.Target.items[0].query, "FlippBokChoy");
      assert.equal(byStore.Target.items[0].priceSource, "weekly_ad");
      assert.equal(byStore.Target.pricing?.label, "Weekly ad, not shelf price");

      assert.equal(byStore.Kroger, undefined);

      const reports = Object.fromEntries(
        body.pricingByStore.map((row) => [row.storeName, row])
      );
      assert.equal(reports.Aldi.source, "weekly_ad");
      assert.equal(reports.Target.source, "weekly_ad");
      assert.equal(reports.Kroger.source, "live");
      assert.doesNotMatch(body.pricingWarning ?? "", /WALMART_CONSUMER_ID/);
      assert.doesNotMatch(body.pricingWarning ?? "", /TARGET_PARTNER/);
    } finally {
      krogerService.searchProducts = originalKrogerSearch;
      krogerService.resolveClosestStore = originalLookup;
      for (const stub of stubs) {
        const provider = flippProviderForStore(stub.store);
        if (provider) {
          provider.searchProducts = stub.original;
        }
      }
      clearPricingEnv();
    }
  });

  it("keeps live Kroger prices when Flipp is also enabled", async () => {
    process.env.FLIPP_ENABLED = "true";
    setKrogerCreds();
    const originalKrogerSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    const krogerFlipp = flippProviderForStore("Kroger");
    const originalFlipp = krogerFlipp?.searchProducts.bind(krogerFlipp);
    let flippCalls = 0;

    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async () => [
      {
        name: "Kroger FlippGuard Teff",
        brand: "Simple Truth",
        storeName: "Kroger",
        locationId: "01400441",
        price: 4.5,
        unit: "oz",
        normalizedUnit: "oz",
        productId: "k-teff",
      },
    ];
    if (krogerFlipp) {
      krogerFlipp.searchProducts = async () => {
        flippCalls += 1;
        return [];
      };
    }

    try {
      const { status, json } = await optimize({
        groceryList: ["FlippGuard Teff"],
        zipCode: "45202",
        stores: ["Kroger"],
      });
      assert.equal(status, 200);
      const body = json as {
        stores: Array<{
          storeName: string;
          items: Array<{ name: string; priceSource?: string }>;
          pricing?: { label: string; source: string };
        }>;
      };
      assert.equal(body.stores[0].storeName, "Kroger");
      assert.equal(body.stores[0].items[0].name, "Kroger FlippGuard Teff");
      assert.equal(body.stores[0].items[0].priceSource, "live");
      assert.equal(body.stores[0].pricing?.label, "Live prices");
      assert.equal(flippCalls, 0);
    } finally {
      krogerService.searchProducts = originalKrogerSearch;
      krogerService.resolveClosestStore = originalLookup;
      if (krogerFlipp && originalFlipp) {
        krogerFlipp.searchProducts = originalFlipp;
      }
      clearPricingEnv();
    }
  });

  it("keeps FLIPP_ENABLED flyer search on a miss and does not look unconfigured", async () => {
    process.env.FLIPP_ENABLED = "true";
    delete process.env.FLIPP_ACCESS_TOKEN;
    setKrogerCreds();

    const originalKrogerSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    const stubs: Array<{
      store: string;
      original: FlippDealsProvider["searchProducts"];
    }> = [];

    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async (term: string) => {
      if (term !== "FlippMissDurian") {
        return [];
      }
      return [
        {
          name: "Simple Truth FlippMissDurian",
          brand: "Kroger",
          storeName: "Kroger",
          locationId: "01400441",
          price: 4.2,
          unit: "count",
          normalizedUnit: "count",
          productId: "k-durian",
        },
      ];
    };

    for (const mapping of FLIPP_MERCHANT_MAPPINGS) {
      const provider = flippProviderForStore(mapping.storeName);
      assert.ok(provider, `expected Flipp mapping for ${mapping.storeName}`);
      stubs.push({
        store: mapping.storeName,
        original: provider.searchProducts.bind(provider),
      });
      provider.searchProducts = async () => [];
    }

    try {
      const { status, json } = await optimize({
        groceryList: ["FlippMissDurian"],
        zipCode: "45202",
      });
      assert.equal(status, 200);
      const body = json as {
        pricingByStore: Array<{
          storeName: string;
          source: string;
          configured: boolean;
          attempted: boolean;
          label: string;
          detail: string;
        }>;
      };
      const reports = Object.fromEntries(
        body.pricingByStore.map((row) => [row.storeName, row])
      );
      assert.equal(reports.Kroger.source, "live");
      for (const storeName of ["Walmart", "Target", "Aldi"]) {
        assert.equal(reports[storeName].configured, true, storeName);
        assert.equal(reports[storeName].attempted, true, storeName);
        assert.equal(reports[storeName].source, "unavailable", storeName);
        assert.equal(reports[storeName].label, "Unavailable", storeName);
        assert.doesNotMatch(reports[storeName].detail, /FLIPP_ENABLED=true/);
        assert.doesNotMatch(reports[storeName].detail, /FLIPP_ACCESS_TOKEN/);
        assert.match(reports[storeName].detail, /not a full shelf catalog/i);
      }
    } finally {
      krogerService.searchProducts = originalKrogerSearch;
      krogerService.resolveClosestStore = originalLookup;
      for (const stub of stubs) {
        const provider = flippProviderForStore(stub.store);
        if (provider) {
          provider.searchProducts = stub.original;
        }
      }
      clearPricingEnv();
    }
  });

  it("puts deal-only banners on the trip only when the price is a weekly ad", async () => {
    process.env.FLIPP_ENABLED = "true";
    setKrogerCreds();
    const originalKrogerSearch = krogerService.searchProducts.bind(krogerService);
    const originalLookup = krogerService.resolveClosestStore.bind(krogerService);
    const stubs: Array<{
      store: string;
      original: FlippDealsProvider["searchProducts"];
    }> = [];
    krogerService.resolveClosestStore = async (zipCode: string) => ({
      locationId: "01400441",
      source: "live" as const,
      zip: zipCode.slice(0, 5),
      lookupFailed: false,
    });
    krogerService.searchProducts = async () => [];
    try {
    await Product.create({
      name: "FlippOnlyQuinoa",
      brand: "Publix",
      storeName: "Publix",
      price: 0.25,
      unit: "count",
      normalizedUnit: "count",
      priceSource: "seed",
      lastUpdated: new Date(),
    });
    await Product.create({
      name: "FlippMissingQuinoa",
      brand: "Sprouts",
      storeName: "Sprouts",
      price: 0.2,
      unit: "count",
      normalizedUnit: "count",
      priceSource: "seed",
      lastUpdated: new Date(),
    });

    for (const mapping of FLIPP_MERCHANT_MAPPINGS) {
      const provider = flippProviderForStore(mapping.storeName);
      assert.ok(provider, mapping.storeName);
      stubs.push({
        store: mapping.storeName,
        original: provider.searchProducts.bind(provider),
      });
      provider.searchProducts = async (term) => {
        if (mapping.storeName !== "Publix" || term !== "FlippOnlyQuinoa") {
          return [];
        }
        return [
          {
            name: "Publix FlippOnlyQuinoa",
            brand: "Publix",
            storeName: "Publix",
            locationId: "30303",
            price: 4,
            unit: "count",
            normalizedUnit: "count",
            priceSource: "weekly_ad",
          },
        ];
      };
    }

      const deal = await optimize({
        groceryList: ["FlippOnlyQuinoa"],
        zipCode: "30303",
      });
      assert.equal(deal.status, 200);
      const dealBody = deal.json as {
        stores: Array<{
          storeName: string;
          items: Array<{ price: number; priceSource?: string }>;
          handoff: { priceLabel?: string; action: { type: string; detail?: string; url?: string } };
          pricing?: { label: string };
        }>;
      };
      assert.equal(dealBody.stores.length, 1);
      assert.equal(dealBody.stores[0].storeName, "Publix");
      assert.equal(dealBody.stores[0].items[0].price, 4);
      assert.equal(dealBody.stores[0].items[0].priceSource, "weekly_ad");
      assert.equal(dealBody.stores[0].pricing?.label, "Weekly ad, not shelf price");
      assert.equal(dealBody.stores[0].handoff.priceLabel, "Weekly ad, not shelf price");
      assert.equal(dealBody.stores[0].handoff.action.type, "shop_list");
      assert.match(dealBody.stores[0].handoff.action.detail ?? "", /not a cart fill/i);
      assert.match(dealBody.stores[0].handoff.action.detail ?? "", /not a shelf price/i);
      assert.match(dealBody.stores[0].handoff.action.url ?? "", /publix\.com/i);

      const miss = await optimize({
        groceryList: ["FlippMissingQuinoa"],
        zipCode: "30303",
      });
      assert.equal(miss.status, 200);
      const missBody = miss.json as {
        stores: Array<{ storeName: string }>;
        unavailable: string[];
        pricingByStore: Array<{ storeName: string; source: string }>;
      };
      assert.equal(
        missBody.stores.some((store) => store.storeName === "Sprouts"),
        false
      );
      assert.ok(missBody.unavailable.some((item) => /quinoa/i.test(item)));
      assert.equal(
        missBody.pricingByStore.find((row) => row.storeName === "Sprouts")?.source,
        "unavailable"
      );
    } finally {
      krogerService.searchProducts = originalKrogerSearch;
      krogerService.resolveClosestStore = originalLookup;
      await Product.deleteMany({ storeName: { $in: ["Publix", "Sprouts"] } });
      for (const stub of stubs) {
        const provider = flippProviderForStore(stub.store);
        if (provider) {
          provider.searchProducts = stub.original;
        }
      }
      clearPricingEnv();
    }
  });

  it("keeps the free split and cart links on by default when billing is enforced", async () => {
    const previous = {
      REVENUECAT_WEBHOOK_SECRET: process.env.REVENUECAT_WEBHOOK_SECRET,
      PLAN_FREE_MULTI_STORE: process.env.PLAN_FREE_MULTI_STORE,
      PLAN_FREE_CART_HANDOFFS: process.env.PLAN_FREE_CART_HANDOFFS,
    };
    delete process.env.REVENUECAT_WEBHOOK_SECRET;
    delete process.env.PLAN_FREE_MULTI_STORE;
    delete process.env.PLAN_FREE_CART_HANDOFFS;
    try {
      const open = await optimize({
      zipCode: "45202", groceryList: ["milk", "bread", "bananas"] });
      assert.equal(open.status, 200);
      const openBody = open.json as { stores: Array<{ storeName: string }>; entitlement?: { plan: string } };
      assert.ok(openBody.stores.length > 1);
      assert.equal(openBody.entitlement, undefined);

      process.env.REVENUECAT_WEBHOOK_SECRET = "webhook-secret";
      const free = await optimize({
      zipCode: "45202", groceryList: ["milk", "bread", "bananas"] });
      assert.equal(free.status, 200);
      const body = free.json as {
        stores: Array<{
          storeName: string;
          items: Array<{ lineId?: string; url?: string; offers?: Array<{ url?: string }> }>;
          handoff: { action: { type: string; label: string; url?: string } };
        }>;
        entitlement?: { plan: string; limited: string[] };
      };
      assert.ok(body.stores.length > 1);
      assert.equal(body.entitlement?.plan, "free");
      assert.equal(body.entitlement?.limited.includes("multiStoreSplit"), false);
      assert.equal(body.entitlement?.limited.includes("cartHandoffs"), false);
      assert.ok(body.entitlement?.limited.includes("ownCoupons"));
      assert.equal(body.stores[0].items[0].lineId?.startsWith("0:"), true);
      assert.equal(Boolean(body.stores[0].items[0].url || body.stores[0].items[0].offers?.some((offer) => offer.url) || body.stores[0].handoff.action.url), true);

      process.env.PLAN_FREE_MULTI_STORE = "false";
      process.env.PLAN_FREE_CART_HANDOFFS = "false";
      const locked = await optimize({
      zipCode: "45202", groceryList: ["milk", "bread", "bananas"] });
      assert.equal(locked.status, 200);
      const lockedBody = locked.json as typeof body;
      assert.equal(lockedBody.stores.length, 1);
      assert.equal(lockedBody.entitlement?.plan, "free");
      assert.ok(lockedBody.entitlement?.limited.includes("multiStoreSplit"));
      assert.ok(lockedBody.entitlement?.limited.includes("cartHandoffs"));
      assert.ok(lockedBody.entitlement?.limited.includes("ownCoupons"));
      assert.equal(lockedBody.stores[0].items[0].url, undefined);
      assert.equal(lockedBody.stores[0].items[0].offers?.some((offer) => offer.url), false);
      assert.equal(lockedBody.stores[0].handoff.action.type, "coming_soon");
      assert.equal(lockedBody.stores[0].handoff.action.label, "Grocery Gitter Pro");
      assert.equal(lockedBody.stores[0].handoff.action.url, undefined);
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});
