import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergeSavedItems, parseSavedListWrite, type SavedListItem } from "./savedList";

function item(id: string, writtenAt: number, quantity = 1): SavedListItem {
  return {
    id,
    name: id,
    brand: "",
    sizeLabel: "",
    quantity,
    checked: false,
    writtenAt,
    baselineStore: "",
    watch: "inherit",
  };
}

describe("saved list merge", () => {
  it("replaces the list when the caller has the current revision", () => {
    const merged = mergeSavedItems([item("milk", 1), item("bread", 1)], [item("eggs", 2)], [], true);
    assert.deepEqual(merged.map((row) => row.id), ["eggs"]);
  });

  it("keeps both sides when the revision is behind and lets a later removal win", () => {
    const merged = mergeSavedItems(
      [item("milk", 2, 1), item("bread", 5)],
      [item("milk", 4, 3), item("eggs", 4)],
      [{ id: "bread", writtenAt: 6 }, { id: "eggs", writtenAt: 1 }],
      false
    );
    const byId = new Map(merged.map((row) => [row.id, row]));
    assert.equal(byId.get("milk")?.quantity, 3);
    assert.equal(byId.has("bread"), false);
    assert.equal(byId.has("eggs"), true);
  });

  it("keeps typed coupons when the save includes them", () => {
    const coupon = {
      id: "c-oreo",
      storeName: "Kroger",
      lineId: "0:large eggs",
      itemName: "Oreo",
      kind: "dollars",
      amount: 1,
      expiresOn: "2026-12-01",
    };
    const withCoupons = parseSavedListWrite({
      listId: "list-123456",
      items: [item("milk", 1)],
      coupons: [coupon],
    });
    assert.equal("error" in withCoupons, false);
    if ("error" in withCoupons) return;
    assert.equal(withCoupons.coupons?.[0].amount, 1);

    const omitted = parseSavedListWrite({
      listId: "list-123456",
      items: [item("milk", 1)],
    });
    assert.equal("error" in omitted, false);
    if ("error" in omitted) return;
    assert.equal(omitted.coupons, undefined);

    const invalid = parseSavedListWrite({
      listId: "list-123456",
      items: [item("milk", 1)],
      coupons: [{ id: "nope" }],
    });
    assert.equal("error" in invalid, true);
  });

  it("rejects a list without ids", () => {
    const parsed = parseSavedListWrite({ listId: "short", items: [] });
    assert.equal("error" in parsed, true);
  });

  it("keeps trip receipts on the account when a save includes them", () => {
    const parsed = parseSavedListWrite({
      listId: "list-123456",
      items: [item("milk", 1)],
      pastTrips: [
        {
          id: "trip-1",
          at: 1_700_000_000_000,
          totalCents: 1250,
          savedCents: 150,
          stores: [{ storeName: "Kroger", totalCents: 1250, items: [{ name: "Milk", quantity: 1 }] }],
        },
      ],
    });
    assert.equal("error" in parsed, false);
    if ("error" in parsed) return;
    assert.equal(parsed.pastTrips?.[0].stores[0].storeName, "Kroger");
    assert.equal(parsed.pastTrips?.[0].stores[0].items[0].name, "Milk");
  });

  it("keeps planned line prices and a planned-vs-paid summary", () => {
    const parsed = parseSavedListWrite({
      listId: "list-123456",
      items: [item("milk", 1)],
      pastTrips: [
        {
          id: "trip-2",
          at: 1_700_000_000_000,
          totalCents: 1250,
          savedCents: 150,
          stores: [{ storeName: "Kroger", totalCents: 1250, items: [{ name: "Milk", quantity: 1, priceCents: 329 }] }],
          proof: {
            matchedLines: 1,
            plannedSubtotalCents: 329,
            paidSubtotalCents: 349,
            varianceCents: 20,
            unmatchedNote: "",
          },
        },
      ],
    });
    assert.equal("error" in parsed, false);
    if ("error" in parsed) return;
    assert.equal(parsed.pastTrips?.[0].stores[0].items[0].priceCents, 329);
    assert.equal(parsed.pastTrips?.[0].proof?.varianceCents, 20);
  });
});
