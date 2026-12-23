import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { matchPlanLinePrice } from "../../public/shopper/summaryPrice.js";

describe("trip summary line prices", () => {
  it("keeps distinct prices when two list rows share a display title", () => {
    const first = {
      itemId: "custom:milk-a",
      quantity: 1,
      product: { id: "custom:milk-a", name: "Milk", catalogName: "Milk", familyName: "Milk" },
    };
    const second = {
      itemId: "custom:milk-b",
      quantity: 1,
      product: { id: "custom:milk-b", name: "Milk", catalogName: "Milk", familyName: "Milk" },
    };
    const stores = [
      {
        storeName: "Kroger",
        items: [
          { lineId: "0:milk", query: "Milk", name: "Kroger Milk", title: "Milk", price: 2.48, quantity: 1, itemTotal: 2.48 },
          { lineId: "1:milk", query: "Milk", name: "Walmart Milk", title: "Milk", price: 3.99, quantity: 1, itemTotal: 3.99 },
        ],
      },
    ];

    assert.equal(matchPlanLinePrice(first, stores, 0), 2.48);
    assert.equal(matchPlanLinePrice(second, stores, 1), 3.99);
  });
});
