import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  emptyOrderMinimum,
  effectiveOrderMinimum,
  handoffMinimumHtml,
  ORDER_MIN_KEY,
  ORDER_MIN_NOTE,
  orderMinimumFieldsHtml,
  orderMinimumHasValue,
  orderMinimumNoteHtml,
  orderMinimumWarning,
  orderMinimumWarningHtml,
  PUBLISHED_ORDER_MINIMUMS,
  publishedOrderMinimum,
  readOrderMinimum,
  saveOrderMinimum,
} from "../../public/shopper/orderMinimum.js";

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

describe("pickup and delivery order minimums", () => {
  it("holds no verified published store minimums", () => {
    assert.deepEqual(PUBLISHED_ORDER_MINIMUMS, {});
    assert.equal(publishedOrderMinimum("Kroger"), null);
    assert.equal(publishedOrderMinimum("Walmart"), null);
    assert.equal(effectiveOrderMinimum("Kroger", emptyOrderMinimum()), null);
    assert.match(orderMinimumNoteHtml(emptyOrderMinimum()), new RegExp(ORDER_MIN_NOTE));
    assert.equal(orderMinimumWarning({ storeName: "Kroger", subtotal: 12 }, emptyOrderMinimum()), null);
    assert.equal(orderMinimumWarningHtml({ storeName: "Walmart", subtotal: 8 }, emptyOrderMinimum()), "");
  });

  it("warns only after the shopper enters a minimum", () => {
    const storage = memory();
    const saved = saveOrderMinimum(storage, {
      tripMinimum: "",
      byStore: { Kroger: "35", Walmart: "" },
      note: "",
    });
    assert.equal(saved.byStore.Kroger, 35);
    assert.equal(orderMinimumHasValue(saved), true);
    assert.equal(readOrderMinimum(storage).byStore.Kroger, 35);
    assert.ok(storage.value.includes("Kroger") || storage.value.length > 0);
    const warning = orderMinimumWarning({ storeName: "Kroger", subtotal: 22.5 }, saved);
    assert.ok(warning);
    assert.equal(warning?.short, 12.5);
    assert.match(warning?.text || "", /your \$35\.00 pickup or delivery minimum/);
    assert.match(warning?.text || "", /before tax/);
    assert.doesNotMatch(warning?.text || "", /Kroger requires|Walmart minimum is/i);
    assert.equal(orderMinimumWarning({ storeName: "Kroger", subtotal: 40 }, saved), null);
    assert.equal(orderMinimumWarning({ storeName: "Walmart", subtotal: 8 }, saved), null);
    const html = orderMinimumWarningHtml({ storeName: "Kroger", subtotal: 22.5 }, saved);
    assert.match(html, /data-order-min-warn="Kroger"/);
    assert.match(handoffMinimumHtml({ storeName: "Kroger", subtotal: 22.5 }, saved), /under your/);
  });

  it("keeps the reminder editor collapsed until the shopper opens it", () => {
    const html = orderMinimumFieldsHtml(emptyOrderMinimum(), ["Kroger"]);
    assert.match(html, /Pickup \/ delivery reminder/);
    assert.match(html, /<details class="order-minimum"/);
    assert.doesNotMatch(html, /<details class="order-minimum"[^>]*open/);
    assert.match(html, /does not look up store minimums/);
    assert.equal(ORDER_MIN_KEY, "gg-order-minimum");
  });
});
