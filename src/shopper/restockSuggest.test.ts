import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mergeRestockSuggestions,
  restockHomeHtml,
  shelfRestockSuggestions,
  tripCadenceSuggestions,
} from "../../public/shopper/restockSuggest.js";

const DAY = 24 * 60 * 60 * 1000;

function trip(at: number, names: string[]) {
  return {
    id: `trip-${at}`,
    at,
    stores: [{ storeName: "Kroger", items: names.map((name) => ({ name, quantity: 1 })) }],
  };
}

describe("restock suggestions", () => {
  it("suggests a grocery whose elapsed time meets the typical trip gap", () => {
    const now = 40 * DAY;
    const trips = [trip(10 * DAY, ["Milk", "Eggs"]), trip(20 * DAY, ["Milk"]), trip(30 * DAY, ["Milk", "Bread"])];
    const hits = tripCadenceSuggestions(trips, now);
    assert.deepEqual(
      hits.map((row) => row.name),
      ["Milk"]
    );
    assert.equal(hits[0].reason, "cadence");
    const tooSoon = tripCadenceSuggestions(trips, 32 * DAY);
    assert.equal(tooSoon.length, 0);
  });

  it("ignores a grocery bought only once", () => {
    const hits = tripCadenceSuggestions([trip(10 * DAY, ["Milk"]), trip(30 * DAY, ["Eggs"])], 50 * DAY);
    assert.equal(hits.length, 0);
  });

  it("merges shelf low and empty rows and hides items already on the list", () => {
    const shelf = shelfRestockSuggestions([
      { name: "Ketchup", label: "Ketchup", family: "ketchup", fullness: "low", choice: "low" },
      { name: "Butter", label: "Butter", family: "butter", fullness: "empty", choice: "out" },
      { name: "Milk", label: "Milk", family: "milk", fullness: "full", choice: "enough" },
    ]);
    assert.deepEqual(
      shelf.map((row) => row.name),
      ["Butter", "Ketchup"]
    );
    const merged = mergeRestockSuggestions({
      trips: [trip(10 * DAY, ["Milk"]), trip(20 * DAY, ["Milk"])],
      shelfItems: [
        { name: "Ketchup", label: "Ketchup", family: "ketchup", choice: "low", fullness: "low" },
        { name: "Milk", label: "Milk", family: "milk", choice: "out", fullness: "empty" },
      ],
      listItems: [{ name: "Ketchup" }],
      now: 40 * DAY,
    });
    assert.deepEqual(
      merged.map((row) => row.name),
      ["Milk"]
    );
    assert.equal(restockHomeHtml([]), "");
    assert.match(restockHomeHtml(merged), /Suggested restock/);
    assert.match(restockHomeHtml(merged), /data-restock-add/);
  });
});
