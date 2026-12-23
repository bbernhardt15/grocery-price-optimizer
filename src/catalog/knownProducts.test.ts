import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { CatalogCache } from "../models/CatalogCache";
import { getBrowseProduct, loadKnownProducts, resetBrowseMemoryCache, suggestCatalog } from "./service";
import type { BrowseProduct } from "./types";

function cacheProduct(id: string, name: string): BrowseProduct {
  const offer = {
    storeName: "Walmart",
    price: 2.5,
    onSale: false,
    availability: "in_stock" as const,
    priceSource: "live" as const,
  };
  return {
    id,
    name,
    brand: "Cache Brand",
    imageUrls: [],
    departmentId: "pantry",
    departmentName: "Pantry",
    storeBrand: false,
    offers: [offer],
    bestOffer: offer,
  };
}

describe("loadKnownProducts cache scan", () => {
  let memory: MongoMemoryServer;

  before(async () => {
    memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
  });

  after(async () => {
    resetBrowseMemoryCache();
    await mongoose.disconnect();
    await memory.stop();
  });

  it("finds a product stored only in the 85th unexpired cache doc", async () => {
    resetBrowseMemoryCache();
    await CatalogCache.deleteMany({});
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const docs = [];
    for (let index = 1; index <= 85; index += 1) {
      const onlyHere = index === 85;
      docs.push({
        cacheKey: `browse:test:${String(index).padStart(3, "0")}`,
        products: [
          cacheProduct(
            onlyHere ? "upc:cache-doc-85" : `upc:cache-doc-${index}`,
            onlyHere ? "Hidden Cache Paprika 85" : `Cache Filler ${index}`
          ),
        ],
        warnings: [],
        expiresAt,
      });
    }
    await CatalogCache.insertMany(docs);

    const known = await loadKnownProducts();
    assert.equal(
      known.some((product) => product.id === "upc:cache-doc-85" && product.name === "Hidden Cache Paprika 85"),
      true
    );

    const suggested = await suggestCatalog("Hidden Cache Paprika 85", 8);
    assert.equal(
      suggested.some((product) => product.name === "Hidden Cache Paprika 85" || product.id === "upc:cache-doc-85"),
      true
    );

    const page = await getBrowseProduct("upc:cache-doc-85");
    assert.equal(page?.id, "upc:cache-doc-85");
    assert.equal(page?.name, "Hidden Cache Paprika 85");
  });
});
