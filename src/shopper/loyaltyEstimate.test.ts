import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  emptyLoyaltyEstimate,
  loyaltyDollarTotal,
  loyaltyEstimateDisplayHtml,
  loyaltyEstimateFieldsHtml,
  loyaltyHasValue,
  LOYALTY_HONESTY,
  LOYALTY_KEY,
  LOYALTY_LABEL,
  parseOptionalAmount,
  readLoyaltyEstimate,
  saveLoyaltyEstimate,
  storeLoyaltyLineHtml,
  YOUR_ESTIMATE,
} from "../../public/shopper/loyaltyEstimate.js";

function memory(initial = "") {
  return {
    value: initial,
    getItem() {
      return this.value;
    },
    setItem(_key: string, value: string) {
      this.value = value;
    },
    removeItem() {
      this.value = "";
    },
  };
}

describe("shopper loyalty and fuel estimate", () => {
  it("keeps an unused estimate empty and off the shelf total", () => {
    assert.equal(parseOptionalAmount("", 500), null);
    assert.equal(parseOptionalAmount("nope", 500), null);
    assert.equal(parseOptionalAmount(-1, 500), null);
    assert.equal(parseOptionalAmount("4.5", 500), 4.5);
    assert.equal(loyaltyHasValue(emptyLoyaltyEstimate()), false);
    assert.equal(loyaltyEstimateDisplayHtml(emptyLoyaltyEstimate()), "");
    const fields = loyaltyEstimateFieldsHtml(emptyLoyaltyEstimate(), ["Kroger"]);
    assert.match(fields, new RegExp(LOYALTY_LABEL));
    assert.match(fields, /<details class="loyalty-estimate"/);
    assert.doesNotMatch(fields, /<details class="loyalty-estimate"[^>]*open/);
    assert.match(fields, /not store data/);
    assert.doesNotMatch(fields, /Kroger Rewards|from Kroger|from Walmart/i);
  });

  it("stores a shopper estimate locally and labels it Your estimate", () => {
    const storage = memory();
    const saved = saveLoyaltyEstimate(storage, {
      tripDollars: "5",
      fuelCentsPerGal: "10",
      byStore: { Kroger: "2.50", Walmart: "" },
    });
    assert.equal(saved.tripDollars, 5);
    assert.equal(saved.fuelCentsPerGal, 10);
    assert.equal(saved.byStore.Kroger, 2.5);
    assert.equal(saved.byStore.Walmart, undefined);
    assert.equal(storage.value.includes(LOYALTY_KEY) || storage.value.length > 0, true);
    const read = readLoyaltyEstimate(storage);
    assert.equal(loyaltyDollarTotal(read, ["Kroger", "Walmart"]), 7.5);
    const html = loyaltyEstimateDisplayHtml(read, ["Kroger"]);
    assert.match(html, new RegExp(YOUR_ESTIMATE));
    assert.match(html, /Your loyalty \/ fuel estimate|loyalty \/ fuel savings/);
    assert.match(html, /\$7\.50/);
    assert.match(html, /10¢ per gallon/);
    assert.match(html, /Your estimate at Kroger: \$2\.50/);
    assert.match(html, new RegExp(LOYALTY_HONESTY.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.doesNotMatch(html, /store data from|Kroger fuel points|Walmart\+/i);
    assert.match(storeLoyaltyLineHtml(read, "Kroger"), /Your estimate: \$2\.50/);
    assert.equal(storeLoyaltyLineHtml(read, "Walmart"), "");
  });

  it("clears storage when every field is blank", () => {
    const storage = memory('{"tripDollars":3}');
    saveLoyaltyEstimate(storage, emptyLoyaltyEstimate());
    assert.equal(storage.value, "");
    assert.equal(loyaltyHasValue(readLoyaltyEstimate(storage)), false);
  });
});
