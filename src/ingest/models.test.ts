import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CatalogMaster, CatalogOffer } from "./models";

function hasIndex(
  indexes: Array<[Record<string, number | string>, unknown?]>,
  expected: Record<string, number>
): boolean {
  return indexes.some(([fields]) => {
    const keys = Object.keys(expected);
    if (Object.keys(fields).length !== keys.length) return false;
    return keys.every((key) => fields[key] === expected[key]);
  });
}

describe("catalog schema indexes", () => {
  it("declares browse, UPC, and key indexes on masters", () => {
    const indexes = CatalogMaster.schema.indexes();
    assert.ok(hasIndex(indexes, { departmentId: 1, status: 1, name: 1 }), "department browse");
    assert.ok(
      hasIndex(indexes, { departmentId: 1, status: 1, outOfScope: 1, name: 1 }),
      "department browse with scope"
    );
    assert.ok(hasIndex(indexes, { status: 1, outOfScope: 1, lastSeenAt: -1 }), "all-aisle lastSeenAt");
    assert.ok(hasIndex(indexes, { upc: 1, status: 1, outOfScope: 1 }), "upc lookup");
    assert.ok(hasIndex(indexes, { outOfScope: 1, departmentId: 1, status: 1 }), "scope census");
    assert.ok(
      indexes.some(([fields]) => fields.name === "text" && fields.brand === "text"),
      "text search"
    );
  });

  it("declares offer join and store indexes used by browse and line pricing", () => {
    const indexes = CatalogOffer.schema.indexes();
    assert.ok(hasIndex(indexes, { productKey: 1, storeName: 1, locationId: 1 }), "unique offer");
    assert.ok(hasIndex(indexes, { productKey: 1, status: 1, outOfScope: 1 }), "browse offer join");
    assert.ok(
      hasIndex(indexes, { productKey: 1, storeName: 1, status: 1, locationId: 1 }),
      "store line pricing"
    );
    assert.ok(hasIndex(indexes, { storeName: 1, status: 1, lastSeenAt: 1 }), "stale refresh queue");
    assert.ok(hasIndex(indexes, { status: 1, lastSeenAt: 1 }), "stale sweep");
  });
});
