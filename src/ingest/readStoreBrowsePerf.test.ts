import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { CatalogMaster, CatalogOffer } from "./models";
import { readStoredRecords } from "./readStore";

describe("browse readStore performance", () => {
  let memory: MongoMemoryServer;

  before(async () => {
    memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
    await CatalogMaster.createIndexes();
    await CatalogOffer.createIndexes();
    const now = new Date("2026-12-25T12:00:00.000Z");
    const masters = [];
    const offers = [];
    for (let index = 0; index < 1600; index += 1) {
      const key = `perf-${String(index).padStart(4, "0")}`;
      const staple = index < 8;
      const names = ["Whole Milk", "Bananas", "Large Eggs", "Chicken Breast", "Sandwich Bread", "Cheddar Cheese", "Salted Butter", "Gala Apples"];
      masters.push({
        key,
        name: staple ? names[index] : `Pantry Item ${index}`,
        brand: "Kroger",
        departmentId: staple ? (index < 3 ? "dairy-eggs" : index === 3 ? "meat-seafood" : index === 4 ? "bakery" : "pantry") : "pantry",
        lastSeenAt: now,
        status: "active" as const,
      });
      offers.push({
        productKey: key,
        storeName: "Walmart",
        price: 1.99,
        zip: "45103",
        lastSeenAt: now,
        status: "active" as const,
        priceSource: "live" as const,
      });
      offers.push({
        productKey: key,
        storeName: "Kroger",
        price: 2.19,
        zip: "45103",
        locationId: "01400468",
        lastSeenAt: now,
        status: "active" as const,
        priceSource: "live" as const,
      });
    }
    await CatalogMaster.insertMany(masters);
    await CatalogOffer.insertMany(offers);
  });

  after(async () => {
    await mongoose.disconnect();
    await memory.stop();
  });

  it("loads an uncached All scan with dual-store offers in under 2.5s", async () => {
    const started = Date.now();
    const stored = await readStoredRecords({ zipCode: "45103", locationId: "01400468" });
    const elapsed = Date.now() - started;
    assert.ok(stored.records.length > 100, `expected a populated scan, got ${stored.records.length}`);
    assert.equal(stored.records.some((row) => row.storeName === "Walmart"), true);
    assert.equal(stored.records.some((row) => row.storeName === "Kroger"), true);
    assert.equal(stored.records.some((row) => row.name === "Whole Milk"), true);
    assert.ok(elapsed < 2500, `uncached All scan took ${elapsed}ms`);
  });
});
