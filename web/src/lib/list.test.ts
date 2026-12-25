import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aisleForName } from "./aisle";
import { addBrowseItem, addNamedItem, groceryListPayload, groupByAisle, parsePastedList } from "./list";
import type { BrowseItem } from "./types";
import { compareBreakdown, formatFreshness } from "./compareMath";
import { fiveDigitZip, formatMoney, savingsAmount } from "./money";
import type { OptimizePlan } from "./types";

describe("new shopper list helpers", () => {
  it("adds named items and groups them by aisle", () => {
    const list = addNamedItem([], "Milk", { departmentName: "Dairy & Eggs" });
    const again = addNamedItem(list, "Milk");
    assert.equal(again[0]?.quantity, 2);
    assert.equal(groupByAisle(again)[0]?.aisle, "Dairy & Eggs");
    assert.deepEqual(groceryListPayload(again), ["2x Milk"]);
  });

  it("categorizes bananas as produce and increments a matching catalog row", () => {
    assert.equal(aisleForName("Bananas").departmentName, "Produce");
    const bananas: BrowseItem = {
      id: "upc:bananas",
      name: "Bananas",
      brand: "Fresh",
      departmentId: "produce",
      departmentName: "Produce",
      offers: [{ storeName: "Walmart", price: 0.54 }],
      bestOffer: { storeName: "Walmart", price: 0.54 },
    };
    const fromShop = addBrowseItem([], bananas);
    const again = addNamedItem(fromShop, "Bananas", aisleForName("Bananas"));
    assert.equal(again.length, 1);
    assert.equal(again[0]?.quantity, 2);
    assert.equal(again[0]?.departmentName, "Produce");
  });

  it("merges generic Bananas into a catalog banana bunch and keeps distinct banana foods separate", () => {
    const bunch = addNamedItem([], "Fresh Bunch of Organic Bananas – 5-7 Bananas", {
      departmentName: "Produce",
    });
    const merged = addNamedItem(bunch, "Bananas", aisleForName("Bananas"));
    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.quantity, 2);
    assert.equal(merged[0]?.name, "Fresh Bunch of Organic Bananas – 5-7 Bananas");

    const plain = addNamedItem(
      addNamedItem([], "Fresh Bunch of Bananas – 5-7 Bananas", { departmentName: "Produce" }),
      "Bananas"
    );
    assert.equal(plain.length, 1);
    assert.equal(plain[0]?.quantity, 2);

    const dried = addNamedItem(addNamedItem([], "Freeze-Dried Bananas"), "Bananas");
    assert.equal(dried.length, 2);
    const bread = addNamedItem(addNamedItem([], "Banana Bread"), "Bananas");
    assert.equal(bread.length, 2);

    const chocolate = addNamedItem(addNamedItem([], "Chocolate Milk"), "Milk");
    assert.equal(chocolate.length, 2);
    const dairy = addNamedItem(addNamedItem([], "Whole Milk"), "Milk");
    assert.equal(dairy.length, 1);
    assert.equal(dairy[0]?.quantity, 2);
  });

  it("parses a pasted list", () => {
    assert.deepEqual(parsePastedList("milk\n- eggs, bread"), ["milk", "eggs", "bread"]);
  });
});

describe("money and zip helpers", () => {
  it("formats prices and ZIP digits", () => {
    assert.equal(formatMoney(3.5), "$3.50");
    assert.equal(savingsAmount(4, 3.5), 0.5);
    assert.equal(fiveDigitZip("45a102xx"), "45102");
  });
});

describe("compare math", () => {
  it("shows split savings against the cheaper single store", () => {
    const plan: OptimizePlan = {
      total: 8.5,
      unavailable: [],
      stores: [
        {
          storeName: "Kroger",
          subtotal: 4,
          items: [
            {
              query: "milk",
              name: "Milk",
              brand: "Kroger",
              storeName: "Kroger",
              price: 4,
              quantity: 1,
              itemTotal: 4,
              offers: [
                { storeName: "Kroger", name: "Milk", price: 4 },
                { storeName: "Walmart", name: "Milk", price: 4.5 },
              ],
            },
          ],
        },
        {
          storeName: "Walmart",
          subtotal: 4.5,
          items: [
            {
              query: "eggs",
              name: "Eggs",
              brand: "GV",
              storeName: "Walmart",
              price: 4.5,
              quantity: 1,
              itemTotal: 4.5,
              offers: [
                { storeName: "Kroger", name: "Eggs", price: 5 },
                { storeName: "Walmart", name: "Eggs", price: 4.5 },
              ],
            },
          ],
        },
      ],
    };
    const breakdown = compareBreakdown(plan, "Ralphs");
    assert.equal(breakdown.splitBetter, true);
    assert.equal(breakdown.bestSingle?.storeName, "Ralphs");
    assert.equal(breakdown.savings, 0.5);
  });

  it("labels stale prices in plain language", () => {
    const now = Date.parse("2026-12-25T12:00:00Z");
    assert.match(formatFreshness("2026-12-24T12:00:00Z", now), /Saved 1 day ago/);
  });
});
