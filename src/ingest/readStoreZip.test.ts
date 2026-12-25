import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { CatalogMaster, CatalogOffer } from "./models";
import { readStoredRecords } from "./readStore";

describe("Kroger ZIP offer coverage", () => {
  let memory: MongoMemoryServer;

  before(async () => {
    memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
    const now = new Date("2026-12-25T12:00:00.000Z");
    await CatalogMaster.create({
      key: "milk-zip",
      name: "Whole Milk",
      brand: "Kroger",
      departmentId: "dairy-eggs",
      lastSeenAt: now,
      status: "active",
    });
    await CatalogOffer.create({
      productKey: "milk-zip",
      storeName: "Kroger",
      price: 3.29,
      locationId: "01400468",
      zip: "45103",
      lastSeenAt: now,
      status: "active",
      priceSource: "live",
    });
  });

  after(async () => {
    await mongoose.disconnect();
    await memory.stop();
  });

  it("matches neighboring ZIP 45102 by nearest location and stays quiet", async () => {
    const stored = await readStoredRecords({
      query: "milk",
      zipCode: "45102",
      locationId: "01400468",
    });
    assert.equal(stored.records.some((row) => row.name === "Whole Milk"), true);
    assert.equal(
      stored.warnings.some((warning) => /aren't ready for your ZIP/i.test(warning)),
      false
    );
  });

  it("uses nearby seed ZIP 45103 offers for 45102 without the orange warning", async () => {
    const stored = await readStoredRecords({
      query: "milk",
      zipCode: "45102",
    });
    assert.equal(stored.records.some((row) => row.name === "Whole Milk"), true);
    assert.equal(
      stored.warnings.some((warning) => /aren't ready for your ZIP/i.test(warning)),
      false
    );
  });

  it("still warns when a distant ZIP has no local or nearby seed coverage", async () => {
    const stored = await readStoredRecords({
      query: "milk",
      zipCode: "10001",
    });
    assert.equal(
      stored.warnings.some((warning) => /aren't ready for your ZIP/i.test(warning)),
      true
    );
  });
});
