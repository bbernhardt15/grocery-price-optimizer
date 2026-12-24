import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  filterProductionAutocomplete,
  isDemoAutocompleteId,
  keepAutocompleteBrand,
} from "./autocompleteFilter";

describe("search-catalog autocomplete filter", () => {
  it("drops demo ids and other-retailer store brands from a milk-style payload", () => {
    const rows = [
      { id: "794", name: "Whole Milk", brand: "Generic" },
      { id: "42046", name: "Vitamin D Whole Milk", brand: "Kroger" },
      { id: "2881960", name: "Whole Milk", brand: "Great Value" },
      { id: "90317", name: "2% Reduced Fat Milk", brand: "Our Family" },
      { id: "2959248", name: "1% Lowfat Grade A Milk", brand: "Publix" },
      { id: "8877146", name: "Fat Free Ultra-Filtered Milk", brand: "Fairlife" },
      { id: "demo-whole-milk-friendly-farms", name: "Whole Milk", brand: "Friendly Farms" },
      { id: "demo-whole-milk-kroger", name: "Whole Milk", brand: "Kroger" },
      { id: "demo-whole-milk-good-gather", name: "Whole Milk", brand: "Good & Gather" },
      { id: "upc:99999700201", name: "2% Milk", brand: "Fairlife" },
    ];
    const kept = filterProductionAutocomplete(rows);
    assert.deepEqual(
      kept.map((row) => `${row.brand}:${row.id}`),
      [
        "Generic:794",
        "Kroger:42046",
        "Great Value:2881960",
        "Fairlife:8877146",
      ]
    );
  });

  it("keeps Kroger-family, Walmart, Generic, and national brands", () => {
    for (const brand of ["Generic", "Kroger", "Simple Truth", "Private Selection", "Great Value", "Equate", "Marketside", "Sam's Choice", "Bettergoods", "Fairlife", "Hood", "Dairy Pure"]) {
      assert.equal(keepAutocompleteBrand(brand), true, brand);
    }
  });

  it("excludes other-retailer store brands", () => {
    for (const brand of ["Friendly Farms", "Good & Gather", "Our Family", "Publix", "Market Pantry", "Member's Mark"]) {
      assert.equal(keepAutocompleteBrand(brand), false, brand);
    }
  });

  it("treats demo- and upc: ids as demo catalog rows", () => {
    assert.equal(isDemoAutocompleteId("demo-whole-milk-friendly-farms"), true);
    assert.equal(isDemoAutocompleteId("upc:99999700201"), true);
    assert.equal(isDemoAutocompleteId("794"), false);
  });
});
