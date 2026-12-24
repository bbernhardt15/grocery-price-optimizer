import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { plannedPaidHtml, readPastTrips, savePastTrip, saveTripProof, tripReceipt } from "../../public/shopper/pastTrips.js";
import { plannedLinesFromTrip, reconcilePaidToPlanned } from "../../public/shopper/tripValue.js";
import { savingsNudge } from "../../public/shopper/savingsNudge.js";

function memory() {
  return {
    value: "",
    getItem() {
      return this.value;
    },
    setItem(_key: string, value: string) {
      this.value = value;
    },
  };
}

describe("shopper planned vs paid", () => {
  it("stores planned line prices and renders a Planned vs. paid card", () => {
    const receipt = tripReceipt({
      id: "trip-proof",
      at: Date.UTC(2026, 11, 20),
      total: 6.18,
      stores: [
        {
          storeName: "Kroger",
          subtotal: 6.18,
          items: [
            { name: "Whole Milk", quantity: 1, price: 3.19, itemTotal: 3.19 },
            { name: "Large Eggs", quantity: 1, price: 2.99, itemTotal: 2.99 },
          ],
        },
      ],
    });
    assert.equal(receipt.stores[0].items[0].priceCents, 319);
    const proof = reconcilePaidToPlanned(plannedLinesFromTrip(receipt), [
      { name: "Whole Milk", quantity: 1, price: 3.19 },
      { name: "Large Eggs", quantity: 2, price: 2.99 },
    ]);
    assert.equal(proof.matchedLines, 2);
    assert.equal(proof.varianceCents, 299);
    const storage = memory();
    savePastTrip(storage, receipt);
    saveTripProof(storage, "trip-proof", proof);
    const saved = readPastTrips(storage)[0];
    assert.equal(saved.proof?.matchedLines, 2);
    assert.equal(saved.proof?.varianceCents, 299);
    const html = plannedPaidHtml(saved);
    assert.match(html, /Planned vs\. paid/);
    assert.match(html, /before tax/);
    assert.match(html, /digital order history/);
    assert.doesNotMatch(html, /paper receipt/i);
  });

  it("asks for digital order history before a comparison exists", () => {
    const html = plannedPaidHtml(
      tripReceipt({
        id: "trip-open",
        stores: [{ storeName: "Kroger", subtotal: 3, items: [{ name: "Milk", quantity: 1, price: 3 }] }],
      })
    );
    assert.match(html, /Paste a digital order history/);
    assert.match(html, /Paper receipts are a poor source/);
    assert.match(html, /data-proof-compare="trip-open"/);
  });

  it("nudges when extra-stop cost eats a split that otherwise clears $5", () => {
    const plans = {
      saved: 6,
      best: { stops: 2, total: 94 },
      baseline: { storeName: "Kroger", total: 100, complete: true },
    };
    assert.equal(savingsNudge(plans), null);
    const nudge = savingsNudge(plans, { extraStopCost: 4, extraMiles: 8.2, milesKnown: true });
    assert.ok(nudge);
    assert.match(nudge.text, /extra-stop estimate of \$4\.00/);
    assert.match(nudge.text, /8\.2 extra miles/);
    assert.match(nudge.text, /leaves \$2\.00 after that cost/);
    assert.doesNotMatch(nudge.text, /-\$/);
    const eaten = savingsNudge(plans, { extraStopCost: 8, extraMiles: 8.2, milesKnown: true });
    assert.ok(eaten);
    assert.match(eaten.text, /is more than that grocery savings/);
    assert.doesNotMatch(eaten.text, /-\$/);
  });
});
