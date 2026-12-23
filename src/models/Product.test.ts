import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Product } from "./Product";

describe("Product schema", () => {
  it("automatically maintains updatedAt on every document", () => {
    assert.deepEqual(Product.schema.get("timestamps"), {
      createdAt: false,
      updatedAt: true,
    });
    assert.equal(Product.schema.pathType("updatedAt"), "real");
  });

  it("indexes name and updatedAt together for cache lookups", () => {
    const indexes = Product.schema.indexes();
    const cacheIndex = indexes.find(
      ([fields]) => fields.name === 1 && fields.updatedAt === -1
    );
    assert.ok(cacheIndex, "expected a compound index on { name: 1, updatedAt: -1 }");
  });

  it("indexes store, upc, productId, and location price lookups", () => {
    const indexes = Product.schema.indexes();
    const has = (expected: Record<string, number>) =>
      indexes.some(([fields]) =>
        Object.entries(expected).every(([key, value]) => fields[key] === value) &&
        Object.keys(fields).length === Object.keys(expected).length
      );
    assert.ok(has({ storeName: 1, upc: 1, updatedAt: -1 }), "store+upc+updatedAt");
    assert.ok(has({ storeName: 1, productId: 1, updatedAt: -1 }), "store+productId+updatedAt");
    assert.ok(has({ upc: 1, updatedAt: -1 }), "upc+updatedAt");
    assert.ok(has({ storeName: 1, locationId: 1, price: 1 }), "store+location+price");
  });

  it("stores live vs weekly-ad vs seed priceSource so demo rows are not treated as live cache", () => {
    const path = Product.schema.path("priceSource");
    assert.ok(path);
    const options = (path as { options?: { enum?: string[]; default?: string } }).options;
    assert.deepEqual(options?.enum, ["live", "weekly_ad", "seed"]);
    assert.equal(options?.default, "seed");
  });
});
